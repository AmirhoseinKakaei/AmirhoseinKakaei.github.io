/**
 * ALGO ACADEMY API — Cloudflare Workers + D1
 * Required D1 binding: DB
 * Required variable: ALLOWED_ORIGINS=https://amirhoseinkakaei.github.io
 * Optional variable: ADMIN_EMAILS=admin@example.com,second@example.com
 *
 * Rooms use D1-backed polling (not WebSockets), so they work with the existing
 * Worker deployment once the additional SQL schema has been applied.
 */
const corsHeaders = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});
const json = (data, status=200, origin="null") => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", ...corsHeaders(origin) }
});
const hex = bytes => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");
const randomHex = n => { const b=new Uint8Array(n); crypto.getRandomValues(b); return hex(b); };
const digest = async s => hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const now = () => Math.floor(Date.now()/1000);
const text = (v,max=200) => String(v??"").trim().slice(0,max);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function passwordHash(password,salt){
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/../g).map(x=>parseInt(x,16))),iterations:310000,hash:"SHA-256"},key,256);
  return hex(bits);
}
function allowedOrigin(request,env){
  const origin=request.headers.get("Origin")||"";
  const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
  return allowed.includes(origin)?origin:null;
}
async function readBody(request){
  const len=Number(request.headers.get("Content-Length")||0);
  if(len>1_500_000)throw new Error("حجم درخواست بیش از حد مجاز است.");
  let raw;
  try{raw=await request.text()}catch(_){throw new Error("خواندن بدنهٔ درخواست ناموفق بود.")}
  if(new TextEncoder().encode(raw).byteLength>1_500_000)throw new Error("حجم درخواست بیش از حد مجاز است.");
  try{return JSON.parse(raw)}catch(_){throw new Error("بدنهٔ درخواست JSON معتبر نیست.")}
}
function isAdmin(user,env){
  const admins=(env.ADMIN_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  return admins.includes(String(user.email||"").toLowerCase());
}
async function profileFor(user,env){
  await env.DB.prepare("INSERT OR IGNORE INTO user_profiles(user_id,display_name,avatar,bio) VALUES(?,?,?,?)")
    .bind(user.id,(user.email||"دانشجو").split("@")[0].slice(0,32)||"دانشجو","🧠","").run();
  const p=await env.DB.prepare("SELECT display_name,avatar,bio,total_xp,is_banned FROM user_profiles WHERE user_id=?").bind(user.id).first();
  return {...p,is_admin:isAdmin(user,env)};
}
async function userFor(request,env){
  const auth=request.headers.get("Authorization")||"";
  const token=auth.startsWith("Bearer ")?auth.slice(7):"";
  if(!token)return null;
  const tokenHash=await digest(token);
  const row=await env.DB.prepare(
    "SELECT users.id,users.email FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>?"
  ).bind(tokenHash,now()).first();
  if(!row)return null;
  const profile=await profileFor(row,env);
  if(profile.is_banned)return null;
  return {...row,profile};
}
async function createSession(userId,env){
  const token=randomHex(32),tokenHash=await digest(token),expires=now()+60*60*24*30;
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(tokenHash,userId,expires).run();
  return token;
}
async function rateLimit(identifier,env){
  const key=await digest(identifier||"unknown");
  if(Math.random()<0.02)await env.DB.prepare("DELETE FROM auth_attempts WHERE created_at<?").bind(now()-86400).run();
  const since=now()-15*60;
  const row=await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_attempts WHERE identifier=? AND created_at>?").bind(key,since).first();
  await env.DB.prepare("INSERT INTO auth_attempts(identifier,created_at) VALUES(?,?)").bind(key,now()).run();
  return Number(row?.n||0)>=12;
}
async function requireAdmin(user,env,origin){
  if(!isAdmin(user,env))return json({error:"دسترسی مدیریت برای این حساب فعال نیست."},403,origin);
  return null;
}
async function getRoom(roomId,user,env){
  const room=await env.DB.prepare("SELECT id,join_code,title,owner_id,status,questions_json,duration_seconds,created_at,ends_at FROM rooms WHERE id=?").bind(roomId).first();
  if(!room)return null;
  if(room.status==="active"&&room.ends_at<=now()){
    await env.DB.prepare("UPDATE rooms SET status='finished' WHERE id=? AND status='active'").bind(roomId).run();
    room.status="finished";
  }
  const member=await env.DB.prepare("SELECT user_id FROM room_members WHERE room_id=? AND user_id=?").bind(roomId,user.id).first();
  if(!member)return {forbidden:true};
  const members=await env.DB.prepare("SELECT rp.user_id,rp.display_name,rp.avatar,rm.score,rm.answered_count,rm.joined_at FROM room_members rm JOIN user_profiles rp ON rp.user_id=rm.user_id WHERE rm.room_id=? ORDER BY rm.score DESC,rm.joined_at ASC").bind(roomId).all();
  const mine=await env.DB.prepare("SELECT question_index,selected_index,is_correct FROM room_answers WHERE room_id=? AND user_id=? ORDER BY question_index").bind(roomId,user.id).all();
  let questions=[];try{questions=JSON.parse(room.questions_json||"[]")}catch(_){}
  const safeQuestions=questions.map(q=>{
    const base={id:q.id,prompt:q.prompt,options:q.options};
    if(room.status==="finished")return {...base,correctIndex:q.correctIndex,explanation:q.explanation||""};
    return base;
  });
  return {id:room.id,code:room.join_code,title:room.title,ownerId:room.owner_id,status:room.status,durationSeconds:room.duration_seconds,createdAt:room.created_at,endsAt:room.ends_at,questions:safeQuestions,members:members.results||[],myAnswers:mine.results||[],isOwner:room.owner_id===user.id};
}
async function handle(request,env){
  const url=new URL(request.url),path=url.pathname.replace(/\/+$/ , "")||"/";
  const origin=allowedOrigin(request,env);
  const publicDirect=(request.method==="GET"&&(path==="/"||path==="/health")&&!request.headers.get("Origin"));
  if(!origin&&!publicDirect)return json({error:"Origin not allowed. مبدأٔ سایت را دقیقاً به ALLOWED_ORIGINS اضافه کن."},403,"null");
  const responseOrigin=origin||"null";
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders(origin)});
  if(path==="/")return json({ok:true,service:"ALGO ACADEMY API",version:"3.0",rooms:"D1 polling"},200,responseOrigin);
  if(path==="/health"){
    if(!env.DB)return json({ok:false,database:false,error:"اتصال پایگاه دادهٔ D1 با نام DB تنظیم نشده است."},500,responseOrigin);
    try{
      await env.DB.prepare("SELECT 1 AS ok").first();
      return json({ok:true,database:true,service:"ALGO ACADEMY API",version:"3.0",time:new Date().toISOString()},200,responseOrigin);
    }catch(error){
      console.error("ALGO ACADEMY health check failed:",error);
      return json({ok:false,database:false,error:"اتصال به پایگاه داده برقرار نشد."},503,responseOrigin);
    }
  }
  if(!env.DB)return json({error:"اتصال پایگاه دادهٔ D1 با نام DB تنظیم نشده است."},500,responseOrigin);
  try{
    // Authentication and account lifecycle
    if(path==="/auth/register"&&request.method==="POST"){
      const data=await readBody(request),email=text(data.email,254).toLowerCase(),password=String(data.password||"");
      if(!emailPattern.test(email))return json({error:"ایمیل معتبر نیست."},400,responseOrigin);
      if(password.length<10||password.length>200)return json({error:"گذرواژه باید بین ۱۰ تا ۲۰۰ نویسه باشد."},400,responseOrigin);
      if(await rateLimit("register:ip:"+(request.headers.get("CF-Connecting-IP")||"unknown"),env)||await rateLimit("register:email:"+email,env))return json({error:"تعداد تلاش‌ها زیاد است؛ ۱۵ دقیقه بعد دوباره امتحان کن."},429,responseOrigin);
      const existing=await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
      if(existing)return json({error:"این ایمیل قبلاً ثبت شده است؛ وارد حساب شو."},409,responseOrigin);
      const id=crypto.randomUUID(),salt=randomHex(16),hash=await passwordHash(password,salt);
      await env.DB.prepare("INSERT INTO users(id,email,password_hash,password_salt) VALUES(?,?,?,?)").bind(id,email,hash,salt).run();
      await env.DB.prepare("INSERT OR IGNORE INTO user_settings(user_id,settings_json) VALUES(?,?)").bind(id,"{}").run();
      await env.DB.prepare("INSERT OR IGNORE INTO sync_meta(user_id,revision) VALUES(?,0)").bind(id).run();
      await profileFor({id,email},env);
      const token=await createSession(id,env);
      return json({token,user:{id,email}},201,responseOrigin);
    }
    if(path==="/auth/login"&&request.method==="POST"){
      const data=await readBody(request),email=text(data.email,254).toLowerCase(),password=String(data.password||"");
      if(!emailPattern.test(email)||!password)return json({error:"ایمیل یا گذرواژه نادرست است."},401,responseOrigin);
      if(await rateLimit("login:ip:"+(request.headers.get("CF-Connecting-IP")||"unknown"),env)||await rateLimit("login:email:"+email,env))return json({error:"تعداد تلاش‌های ورود زیاد است؛ ۱۵ دقیقه بعد دوباره امتحان کن."},429,responseOrigin);
      const row=await env.DB.prepare("SELECT id,email,password_hash,password_salt FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
      if(!row)return json({error:"ایمیل یا گذرواژه نادرست است."},401,responseOrigin);
      const candidate=await passwordHash(password,row.password_salt);
      if(candidate!==row.password_hash)return json({error:"ایمیل یا گذرواژه نادرست است."},401,responseOrigin);
      const profile=await profileFor(row,env);if(profile.is_banned)return json({error:"این حساب امکان ورود ندارد."},403,responseOrigin);
      const token=await createSession(row.id,env);
      return json({token,user:{id:row.id,email:row.email}},200,responseOrigin);
    }
    if(path==="/auth/recover"&&request.method==="POST"){
      const data=await readBody(request),email=text(data.email,254).toLowerCase(),recoveryCode=text(data.recoveryCode,80).replace(/[\s-]/g,"").toUpperCase(),newPassword=String(data.newPassword||"");
      if(!emailPattern.test(email)||recoveryCode.length!==32)return json({error:"ایمیل یا کد بازیابی معتبر نیست."},400,responseOrigin);
      if(newPassword.length<10||newPassword.length>200)return json({error:"گذرواژهٔ جدید باید بین ۱۰ تا ۲۰۰ نویسه باشد."},400,responseOrigin);
      if(await rateLimit("recover:ip:"+(request.headers.get("CF-Connecting-IP")||"unknown"),env)||await rateLimit("recover:email:"+email,env))return json({error:"تعداد تلاش‌های بازیابی زیاد است؛ ۱۵ دقیقه بعد دوباره امتحان کن."},429,responseOrigin);
      const row=await env.DB.prepare("SELECT u.id,ar.code_hash,ar.expires_at FROM users u JOIN account_recovery ar ON ar.user_id=u.id WHERE u.email=? COLLATE NOCASE").bind(email).first();
      if(!row||Number(row.expires_at)<=now()||await digest(recoveryCode)!==row.code_hash)return json({error:"ایمیل یا کد بازیابی نادرست است یا مهلت آن تمام شده."},401,responseOrigin);
      const salt=randomHex(16),hash=await passwordHash(newPassword,salt);
      await env.DB.batch([env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(hash,salt,row.id),env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(row.id),env.DB.prepare("DELETE FROM account_recovery WHERE user_id=?").bind(row.id)]);
      return json({ok:true,message:"گذرواژه بازنشانی شد. اکنون با گذرواژهٔ جدید وارد شو."},200,responseOrigin);
    }
    if(path==="/auth/logout"&&request.method==="POST"){
      const auth=request.headers.get("Authorization")||"",token=auth.startsWith("Bearer ")?auth.slice(7):"";
      if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
      return json({ok:true},200,responseOrigin);
    }
    // Public learning content and announcements
    if(path==="/content"&&request.method==="GET"){
      const rows=await env.DB.prepare("SELECT id,kind,chapter_key,title,body,metadata_json,updated_at FROM custom_content WHERE published=1 ORDER BY updated_at DESC LIMIT 200").all();
      const announcements=await env.DB.prepare("SELECT id,title,body,updated_at FROM custom_content WHERE kind='announcement' AND published=1 ORDER BY updated_at DESC LIMIT 10").all();
      return json({items:rows.results||[],announcements:announcements.results||[]},200,responseOrigin);
    }
    const user=await userFor(request,env);
    if(!user)return json({error:"نشست معتبر نیست یا منقضی شده است؛ دوباره وارد حساب شو."},401,responseOrigin);
    if(path==="/auth/me"&&request.method==="GET")return json({user:{id:user.id,email:user.email},profile:user.profile},200,responseOrigin);
    if(path==="/auth/recovery-code"&&request.method==="POST"){
      if(await rateLimit("recovery-code:user:"+user.id,env))return json({error:"برای ساخت کد تازه کمی بعد دوباره تلاش کن."},429,responseOrigin);
      const recoveryCode=randomHex(16).toUpperCase(),codeHash=await digest(recoveryCode);
      await env.DB.prepare("INSERT INTO account_recovery(user_id,code_hash,created_at,expires_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET code_hash=excluded.code_hash,created_at=excluded.created_at,expires_at=excluded.expires_at").bind(user.id,codeHash,now(),now()+60*60*24*90).run();
      return json({recoveryCode,expiresAt:now()+60*60*24*90},200,responseOrigin);
    }
    if(path==="/auth/change-password"&&request.method==="POST"){
      const data=await readBody(request),oldPassword=String(data.oldPassword||""),newPassword=String(data.newPassword||"");
      if(await rateLimit("change-password:user:"+user.id,env))return json({error:"تلاش‌های تغییر گذرواژه زیاد است؛ ۱۵ دقیقه بعد دوباره امتحان کن."},429,responseOrigin);
      if(newPassword.length<10||newPassword.length>200)return json({error:"گذرواژهٔ جدید باید بین ۱۰ تا ۲۰۰ نویسه باشد."},400,responseOrigin);
      const row=await env.DB.prepare("SELECT password_hash,password_salt FROM users WHERE id=?").bind(user.id).first();
      if(!row||await passwordHash(oldPassword,row.password_salt)!==row.password_hash)return json({error:"گذرواژهٔ فعلی درست نیست."},401,responseOrigin);
      const salt=randomHex(16),hash=await passwordHash(newPassword,salt);
      await env.DB.batch([env.DB.prepare("UPDATE users SET password_hash=?,password_salt=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(hash,salt,user.id),env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(user.id),env.DB.prepare("DELETE FROM account_recovery WHERE user_id=?").bind(user.id)]);
      return json({ok:true,message:"گذرواژه تغییر کرد؛ برای امنیت، دوباره وارد شو."},200,responseOrigin);
    }
    // Profile and local/cloud progress
    if(path==="/profile"&&request.method==="GET")return json({profile:user.profile},200,responseOrigin);
    const publicProfileRoute=path.match(/^\/profiles\/([a-f0-9-]+)$/i);
    if(publicProfileRoute&&request.method==="GET"){
      const row=await env.DB.prepare("SELECT p.user_id,p.display_name,p.avatar,p.bio,p.total_xp,p.created_at FROM user_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=? AND p.is_banned=0").bind(publicProfileRoute[1]).first();
      if(!row)return json({error:"پروفایل پیدا نشد."},404,responseOrigin);
      return json({profile:row,isSelf:row.user_id===user.id},200,responseOrigin);
    }
    if(path==="/profile"&&request.method==="PUT"){
      const data=await readBody(request),displayName=text(data.displayName,32),avatar=text(data.avatar,12),bio=text(data.bio,180);
      if(!displayName)return json({error:"نام نمایشی نمی‌تواند خالی باشد."},400,responseOrigin);
      await env.DB.prepare("UPDATE user_profiles SET display_name=?,avatar=?,bio=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(displayName,avatar||"🧠",bio,user.id).run();
      const profile=await profileFor(user,env);return json({profile},200,responseOrigin);
    }
    if(path==="/sync"&&request.method==="GET"){
      const row=await env.DB.prepare("SELECT settings_json,updated_at FROM user_settings WHERE user_id=?").bind(user.id).first();
      const meta=await env.DB.prepare("SELECT revision,updated_at FROM sync_meta WHERE user_id=?").bind(user.id).first();
      let snapshot={};try{snapshot=JSON.parse(row?.settings_json||"{}")}catch(_){}
      return json({snapshot,revision:meta?.revision||0,updatedAt:meta?.updated_at||row?.updated_at||null},200,responseOrigin);
    }
    if(path==="/sync"&&request.method==="PUT"){
      const data=await readBody(request),snapshot=data.snapshot;
      if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return json({error:"ساختار پشتیبان معتبر نیست."},400,responseOrigin);
      const allowed=["algoCompleted","algoBeginnerNotes","algoQuizScores","algoMockExamHistory","algoDailyMission","algoXP","algoReviewDates","algoAvatar","algoSound","algoFocus","algoStudyPlan","algoMastery","algoQuizHistory","algoBookmarks","algoMistakes","algoCustomProfile","algoXPLog","algoTheme","algoActivityDaily","algoQuestClaims","algoSeenAnnouncements"];
      const clean={};for(const key of allowed)if(Object.prototype.hasOwnProperty.call(snapshot,key))clean[key]=snapshot[key];
      const encoded=JSON.stringify(clean);if(encoded.length>1_200_000)return json({error:"حجم اطلاعات بیش از حد مجاز است."},413,responseOrigin);
      await env.DB.prepare("INSERT OR IGNORE INTO sync_meta(user_id,revision) VALUES(?,0)").bind(user.id).run();
      const current=await env.DB.prepare("SELECT revision FROM sync_meta WHERE user_id=?").bind(user.id).first();
      const expected=Number.isInteger(data.baseRevision)?data.baseRevision:null;
      const settingsWrite=env.DB.prepare("INSERT INTO user_settings(user_id,settings_json,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json,updated_at=CURRENT_TIMESTAMP").bind(user.id,encoded);
      const revisionWrite=env.DB.prepare("INSERT INTO sync_meta(user_id,revision,updated_at) VALUES(?,1,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET revision=revision+1,updated_at=CURRENT_TIMESTAMP").bind(user.id);
      const xpWrite=env.DB.prepare("UPDATE user_profiles SET total_xp=MAX(total_xp,?),updated_at=CURRENT_TIMESTAMP WHERE user_id=?").bind(Math.max(0,Math.min(10000000,Number(clean.algoXP)||0)),user.id);
      if(expected!==null){
        // Compare-and-swap داخل همان batch تراکنشی؛ دو دستگاه نمی‌توانند یک revision را هم‌زمان بازنویسی کنند.
        const claim=env.DB.prepare("UPDATE sync_meta SET revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND revision=?").bind(user.id,expected);
        const guardedSettings=env.DB.prepare("INSERT INTO user_settings(user_id,settings_json,updated_at) SELECT ?,?,CURRENT_TIMESTAMP WHERE EXISTS(SELECT 1 FROM sync_meta WHERE user_id=? AND revision=?) ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json,updated_at=CURRENT_TIMESTAMP").bind(user.id,encoded,user.id,expected);
        const guardedXp=env.DB.prepare("UPDATE user_profiles SET total_xp=MAX(total_xp,?),updated_at=CURRENT_TIMESTAMP WHERE user_id=? AND EXISTS(SELECT 1 FROM sync_meta WHERE user_id=? AND revision=?)").bind(Math.max(0,Math.min(10000000,Number(clean.algoXP)||0)),user.id,user.id,expected);
        const results=await env.DB.batch([guardedSettings,guardedXp,claim]);
        if(!Number(results?.[2]?.meta?.changes||0)){
          const remote=await env.DB.prepare("SELECT settings_json FROM user_settings WHERE user_id=?").bind(user.id).first();
          const latest=await env.DB.prepare("SELECT revision FROM sync_meta WHERE user_id=?").bind(user.id).first();
          let remoteSnapshot={};try{remoteSnapshot=JSON.parse(remote?.settings_json||"{}")}catch(_){}
          return json({error:"پیشرفت در دستگاه دیگری تغییر کرده است.",conflict:true,snapshot:remoteSnapshot,revision:Number(latest?.revision||0)},409,responseOrigin);
        }
      }else{
        await env.DB.batch([settingsWrite,revisionWrite,xpWrite]);
      }
      const meta=await env.DB.prepare("SELECT revision,updated_at FROM sync_meta WHERE user_id=?").bind(user.id).first();
      return json({ok:true,revision:Number(meta?.revision||0),updatedAt:meta?.updated_at||null},200,responseOrigin);
    }
    // Learning analytics leaderboard (XP is a progress signal, not a prize balance)
    if(path==="/leaderboard"&&request.method==="GET"){
      const limit=Math.min(100,Math.max(5,Number(url.searchParams.get("limit"))||30));
      const rows=await env.DB.prepare("SELECT p.user_id,p.display_name,p.avatar,p.total_xp FROM user_profiles p WHERE p.is_banned=0 ORDER BY p.total_xp DESC,p.updated_at ASC LIMIT ?").bind(limit).all();
      return json({items:(rows.results||[]).map((r,i)=>({...r,rank:i+1}))},200,responseOrigin);
    }
    // Friends and direct challenges
    if(path==="/friends"&&request.method==="GET"){
      const rows=await env.DB.prepare(`SELECT f.requester_id,f.addressee_id,f.status,f.created_at,
        p1.display_name AS requester_name,p1.avatar AS requester_avatar,p2.display_name AS addressee_name,p2.avatar AS addressee_avatar
        FROM friend_requests f JOIN user_profiles p1 ON p1.user_id=f.requester_id JOIN user_profiles p2 ON p2.user_id=f.addressee_id
        WHERE f.requester_id=? OR f.addressee_id=? ORDER BY f.created_at DESC LIMIT 200`).bind(user.id,user.id).all();
      return json({items:rows.results||[]},200,responseOrigin);
    }
    if(path==="/friends"&&request.method==="POST"){
      const data=await readBody(request),target=text(data.email,254).toLowerCase();
      if(!emailPattern.test(target))return json({error:"ایمیل دوست معتبر نیست."},400,responseOrigin);
      const person=await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(target).first();
      if(!person)return json({error:"کاربری با این ایمیل پیدا نشد."},404,responseOrigin);
      if(person.id===user.id)return json({error:"نمی‌توانی خودت را اضافه کنی."},400,responseOrigin);
      await profileFor({id:person.id,email:target},env);
      const result=await env.DB.prepare("INSERT OR IGNORE INTO friend_requests(requester_id,addressee_id,status) VALUES(?,?, 'pending')").bind(user.id,person.id).run();
      if(!result.meta?.changes)return json({error:"درخواست دوستی قبلاً ثبت شده یا ارتباط موجود است."},409,responseOrigin);
      await env.DB.prepare("INSERT INTO notifications(id,user_id,kind,payload_json) VALUES(?,?,?,?)").bind(crypto.randomUUID(),person.id,"friend_request",JSON.stringify({from:user.id})).run();
      return json({ok:true},201,responseOrigin);
    }
    const friendAction=path.match(/^\/friends\/([a-f0-9-]+)\/(accept|decline|remove|challenge)$/i);
    if(friendAction&&friendAction[2]==="challenge"&&request.method==="POST"){
      const other=friendAction[1],data=await readBody(request),roomId=text(data.roomId,64);
      const relation=await env.DB.prepare("SELECT status FROM friend_requests WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)").bind(user.id,other,other,user.id).first();
      if(!relation||relation.status!=="accepted")return json({error:"برای دعوت به رقابت، ابتدا باید دوست باشید."},403,responseOrigin);
      const room=await env.DB.prepare("SELECT id,join_code,title,owner_id,status FROM rooms WHERE id=?").bind(roomId).first();
      if(!room||room.owner_id!==user.id||room.status!=="waiting")return json({error:"ابتدا یک اتاق در انتظار بساز؛ فقط سازنده می‌تواند دعوت بفرستد."},400,responseOrigin);
      await env.DB.prepare("INSERT INTO notifications(id,user_id,kind,payload_json) VALUES(?,?,?,?)").bind(crypto.randomUUID(),other,"room_invite",JSON.stringify({from:user.id,roomId:room.id,code:room.join_code,title:room.title})).run();
      return json({ok:true},201,responseOrigin);
    }
    if(friendAction&&["PATCH","DELETE"].includes(request.method)){
      const other=friendAction[1],action=friendAction[2];
      const row=await env.DB.prepare("SELECT requester_id,addressee_id FROM friend_requests WHERE (requester_id=? AND addressee_id=?) OR (requester_id=? AND addressee_id=?)").bind(user.id,other,other,user.id).first();
      if(!row)return json({error:"درخواست دوستی پیدا نشد."},404,responseOrigin);
      if(action==="accept"){
        if(row.addressee_id!==user.id)return json({error:"فقط دریافت‌کننده می‌تواند درخواست را بپذیرد."},403,responseOrigin);
        await env.DB.prepare("UPDATE friend_requests SET status='accepted',updated_at=CURRENT_TIMESTAMP WHERE requester_id=? AND addressee_id=?").bind(row.requester_id,row.addressee_id).run();
        await env.DB.prepare("INSERT INTO notifications(id,user_id,kind,payload_json) VALUES(?,?,?,?)").bind(crypto.randomUUID(),row.requester_id,"friend_accepted",JSON.stringify({from:user.id})).run();
      } else if(action==="decline"){
        if(row.addressee_id!==user.id)return json({error:"فقط دریافت‌کننده می‌تواند درخواست را رد کند."},403,responseOrigin);
        await env.DB.prepare("UPDATE friend_requests SET status='declined',updated_at=CURRENT_TIMESTAMP WHERE requester_id=? AND addressee_id=?").bind(row.requester_id,row.addressee_id).run();
        await env.DB.prepare("INSERT INTO notifications(id,user_id,kind,payload_json) VALUES(?,?,?,?)").bind(crypto.randomUUID(),row.requester_id,"friend_declined",JSON.stringify({from:user.id})).run();
      } else {
        await env.DB.prepare("DELETE FROM friend_requests WHERE requester_id=? AND addressee_id=?").bind(row.requester_id,row.addressee_id).run();
      }
      return json({ok:true},200,responseOrigin);
    }
    // Study teams: invitation is by a shareable join code.
    if(path==="/teams"&&request.method==="GET"){
      const rows=await env.DB.prepare(`SELECT t.id,t.name,t.join_code,t.owner_id,tm.role,COUNT(m.user_id) AS member_count,COALESCE(SUM(p.total_xp),0) AS total_xp
        FROM team_members mine JOIN teams t ON t.id=mine.team_id JOIN team_members m ON m.team_id=t.id
        JOIN user_profiles p ON p.user_id=m.user_id JOIN team_members tm ON tm.team_id=t.id AND tm.user_id=?
        WHERE mine.user_id=? GROUP BY t.id ORDER BY total_xp DESC,t.created_at DESC`).bind(user.id,user.id).all();
      return json({items:rows.results||[]},200,responseOrigin);
    }
    if(path==="/teams"&&request.method==="POST"){
      const data=await readBody(request),name=text(data.name,48);if(name.length<2)return json({error:"نام گروه باید دست‌کم دو نویسه باشد."},400,responseOrigin);
      const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE user_id=?").bind(user.id).first();if(Number(count?.n||0)>=5)return json({error:"هر حساب می‌تواند حداکثر عضو پنج گروه باشد."},409,responseOrigin);
      const id=crypto.randomUUID(),code=randomHex(4).toUpperCase();
      await env.DB.batch([env.DB.prepare("INSERT INTO teams(id,name,join_code,owner_id,created_at) VALUES(?,?,?,?,?)").bind(id,name,code,user.id,now()),env.DB.prepare("INSERT INTO team_members(team_id,user_id,role) VALUES(?,?,'owner')").bind(id,user.id)]);
      return json({id,code},201,responseOrigin);
    }
    if(path==="/teams/join"&&request.method==="POST"){
      const data=await readBody(request),code=text(data.code,16).toUpperCase();const team=await env.DB.prepare("SELECT id FROM teams WHERE join_code=?").bind(code).first();
      if(!team)return json({error:"کد گروه پیدا نشد."},404,responseOrigin);
      const current=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE user_id=?").bind(user.id).first();if(Number(current?.n||0)>=5)return json({error:"هر حساب می‌تواند حداکثر عضو پنج گروه باشد."},409,responseOrigin);
      const members=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(team.id).first();if(Number(members?.n||0)>=20)return json({error:"ظرفیت گروه (۲۰ نفر) تکمیل شده است."},409,responseOrigin);
      const result=await env.DB.prepare("INSERT OR IGNORE INTO team_members(team_id,user_id,role) VALUES(?,?,'member')").bind(team.id,user.id).run();
      if(!result.meta?.changes)return json({error:"از قبل عضو این گروه هستی."},409,responseOrigin);
      return json({id:team.id},200,responseOrigin);
    }
    const teamRoute=path.match(/^\/teams\/([a-f0-9-]+)(?:\/(leave|delete))?$/i);
    if(teamRoute){
      const [,teamId,action]=teamRoute;const membership=await env.DB.prepare("SELECT role FROM team_members WHERE team_id=? AND user_id=?").bind(teamId,user.id).first();
      if(!membership)return json({error:"عضو این گروه نیستی."},403,responseOrigin);
      if(request.method==="GET"&&!action){
        const team=await env.DB.prepare("SELECT id,name,join_code,owner_id,created_at FROM teams WHERE id=?").bind(teamId).first();if(!team)return json({error:"گروه پیدا نشد."},404,responseOrigin);
        const members=await env.DB.prepare("SELECT p.user_id,p.display_name,p.avatar,p.total_xp,tm.role,tm.joined_at FROM team_members tm JOIN user_profiles p ON p.user_id=tm.user_id WHERE tm.team_id=? ORDER BY p.total_xp DESC,tm.joined_at ASC").bind(teamId).all();return json({team,members:members.results||[]},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="leave"){
        const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(teamId).first();
        if(membership.role==="owner"&&Number(count?.n||0)>1)return json({error:"سازنده تا وقتی اعضای دیگری در گروه هستند نمی‌تواند خارج شود؛ ابتدا گروه را حذف کن."},409,responseOrigin);
        if(membership.role==="owner")await env.DB.prepare("DELETE FROM teams WHERE id=?").bind(teamId).run();else await env.DB.prepare("DELETE FROM team_members WHERE team_id=? AND user_id=?").bind(teamId,user.id).run();
        return json({ok:true},200,responseOrigin);
      }
      if(request.method==="DELETE"&&action==="delete"){
        const team=await env.DB.prepare("SELECT owner_id FROM teams WHERE id=?").bind(teamId).first();if(team?.owner_id!==user.id)return json({error:"فقط سازندهٔ گروه می‌تواند آن را حذف کند."},403,responseOrigin);
        await env.DB.prepare("DELETE FROM teams WHERE id=?").bind(teamId).run();return json({ok:true},200,responseOrigin);
      }
    }
    // Timed team-vs-team study matches. Answers and scoring are committed on the server.
    if(path==="/team-matches"&&request.method==="GET"){
      const rows=await env.DB.prepare(`SELECT m.id,m.join_code,m.title,m.status,m.duration_seconds,m.created_at,m.ends_at,
        a.name AS home_name,b.name AS away_name,m.owner_team_id,m.opponent_team_id
        FROM team_matches m JOIN team_match_members mine ON mine.match_id=m.id
        JOIN teams a ON a.id=m.owner_team_id LEFT JOIN teams b ON b.id=m.opponent_team_id
        WHERE mine.user_id=? AND m.status IN ('waiting','active') GROUP BY m.id ORDER BY m.created_at DESC LIMIT 30`).bind(user.id).all();
      return json({items:rows.results||[]},200,responseOrigin);
    }
    if(path==="/team-matches"&&request.method==="POST"){
      const data=await readBody(request),teamId=text(data.teamId,64),title=text(data.title||"نبرد گروهی الگوریتم",60),duration=Math.max(60,Math.min(1800,Number(data.durationSeconds)||300));
      const owner=await env.DB.prepare("SELECT role FROM team_members WHERE team_id=? AND user_id=?").bind(teamId,user.id).first();
      if(!owner||owner.role!=="owner")return json({error:"برای ساخت رقابت، باید سازندهٔ گروه انتخاب‌شده باشی."},403,responseOrigin);
      const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(teamId).first();
      if(Number(count?.n||0)<1)return json({error:"گروه انتخاب‌شده عضو فعالی ندارد."},409,responseOrigin);
      const questions=Array.isArray(data.questions)?data.questions.slice(0,30):[];
      if(questions.length<3)return json({error:"برای ساخت رقابت دست‌کم ۳ سؤال لازم است."},400,responseOrigin);
      const clean=questions.map((q,i)=>({id:text(q.id||String(i),40),prompt:text(q.prompt,600),options:Array.isArray(q.options)?q.options.slice(0,4).map(x=>text(x,240)):[],correctIndex:Number(q.correctIndex),explanation:text(q.explanation,1200)}));
      if(clean.some(q=>!q.prompt||q.options.length!==4||q.options.some(x=>!x)||new Set(q.options).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3))return json({error:"ساختار یکی از سؤال‌ها معتبر نیست."},400,responseOrigin);
      const id=crypto.randomUUID(),code=randomHex(4).toUpperCase(),created=now();
      await env.DB.batch([
        env.DB.prepare("INSERT INTO team_matches(id,join_code,title,owner_team_id,opponent_team_id,owner_id,status,questions_json,duration_seconds,created_at,ends_at) VALUES(?,?,?, ?,NULL,?,'waiting',?,?,?,0)").bind(id,code,title,teamId,user.id,JSON.stringify(clean),duration,created),
        env.DB.prepare("INSERT INTO team_match_members(match_id,team_id,user_id) SELECT ?,team_id,user_id FROM team_members WHERE team_id=?").bind(id,teamId)
      ]);
      return json({id,code},201,responseOrigin);
    }
    if(path==="/team-matches/join"&&request.method==="POST"){
      const data=await readBody(request),code=text(data.code,16).toUpperCase(),teamId=text(data.teamId,64);
      const match=await env.DB.prepare("SELECT id,owner_team_id,opponent_team_id,status FROM team_matches WHERE join_code=?").bind(code).first();
      if(!match)return json({error:"کد رقابت تیمی پیدا نشد."},404,responseOrigin);
      if(match.status!=="waiting"||match.opponent_team_id)return json({error:"این رقابت قبلاً پذیرفته شده یا شروع شده است."},409,responseOrigin);
      if(match.owner_team_id===teamId)return json({error:"یک گروه نمی‌تواند با خودش رقابت کند."},400,responseOrigin);
      const owner=await env.DB.prepare("SELECT role FROM team_members WHERE team_id=? AND user_id=?").bind(teamId,user.id).first();
      if(!owner||owner.role!=="owner")return json({error:"فقط سازندهٔ گروه می‌تواند رقابت را از طرف آن بپذیرد."},403,responseOrigin);
      const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM team_members WHERE team_id=?").bind(teamId).first();
      if(Number(count?.n||0)<1)return json({error:"گروه انتخاب‌شده عضو فعالی ندارد."},409,responseOrigin);
      await env.DB.batch([
        env.DB.prepare("UPDATE team_matches SET opponent_team_id=? WHERE id=? AND opponent_team_id IS NULL AND status='waiting'").bind(teamId,match.id),
        env.DB.prepare("INSERT INTO team_match_members(match_id,team_id,user_id) SELECT ?,team_id,user_id FROM team_members WHERE team_id=? AND EXISTS(SELECT 1 FROM team_matches WHERE id=? AND opponent_team_id=? AND status='waiting')").bind(match.id,teamId,match.id,teamId)
      ]);
      const accepted=await env.DB.prepare("SELECT opponent_team_id FROM team_matches WHERE id=?").bind(match.id).first();
      if(accepted?.opponent_team_id!==teamId)return json({error:"یک گروه دیگر زودتر این رقابت را پذیرفت."},409,responseOrigin);
      return json({id:match.id},200,responseOrigin);
    }
    const teamMatchRoute=path.match(/^\/team-matches\/([a-f0-9-]+)(?:\/(start|answer|finish|leave))?$/i);
    if(teamMatchRoute){
      const [,matchId,action]=teamMatchRoute;
      const match=await env.DB.prepare("SELECT * FROM team_matches WHERE id=?").bind(matchId).first();
      if(!match)return json({error:"رقابت تیمی پیدا نشد."},404,responseOrigin);
      if(match.status==="active"&&match.ends_at<=now()){
        await env.DB.prepare("UPDATE team_matches SET status='finished' WHERE id=? AND status='active'").bind(matchId).run();match.status="finished";
      }
      const mine=await env.DB.prepare("SELECT team_id FROM team_match_members WHERE match_id=? AND user_id=?").bind(matchId,user.id).first();
      if(!mine)return json({error:"عضو یکی از دو گروه این رقابت نیستی."},403,responseOrigin);
      if(request.method==="GET"&&!action){
        const [home,away,members,answers]=await Promise.all([
          env.DB.prepare("SELECT id,name FROM teams WHERE id=?").bind(match.owner_team_id).first(),
          match.opponent_team_id?env.DB.prepare("SELECT id,name FROM teams WHERE id=?").bind(match.opponent_team_id).first():Promise.resolve(null),
          env.DB.prepare(`SELECT mm.team_id,mm.user_id,mm.score,mm.answered_count,p.display_name,p.avatar,t.name AS team_name
            FROM team_match_members mm JOIN user_profiles p ON p.user_id=mm.user_id JOIN teams t ON t.id=mm.team_id
            WHERE mm.match_id=? ORDER BY mm.team_id,mm.score DESC,mm.joined_at ASC`).bind(matchId).all(),
          env.DB.prepare("SELECT question_index,selected_index,is_correct FROM team_match_answers WHERE match_id=? AND user_id=? ORDER BY question_index").bind(matchId,user.id).all()
        ]);
        let questions=[];try{questions=JSON.parse(match.questions_json||"[]")}catch(_){}
        const safe=questions.map(q=>match.status==="finished"?q:{id:q.id,prompt:q.prompt,options:q.options});
        const all=members.results||[],teams=[match.owner_team_id,match.opponent_team_id].filter(Boolean).map(id=>{const group=all.filter(m=>m.team_id===id);return {id,name:group[0]?.team_name||"گروه",score:group.reduce((sum,m)=>sum+Number(m.score||0),0),answered:group.reduce((sum,m)=>sum+Number(m.answered_count||0),0),members:group}});
        return json({match:{id:match.id,code:match.join_code,title:match.title,status:match.status,durationSeconds:match.duration_seconds,createdAt:match.created_at,endsAt:match.ends_at,questions:safe,teams,myTeamId:mine.team_id,myAnswers:answers.results||[],isOwner:match.owner_id===user.id}},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="start"){
        if(match.owner_id!==user.id)return json({error:"فقط سازندهٔ رقابت می‌تواند آن را شروع کند."},403,responseOrigin);
        if(match.status!=="waiting"||!match.opponent_team_id)return json({error:"ابتدا گروه رقیب باید با کد دعوت وارد شود."},409,responseOrigin);
        const [a,b]=await Promise.all([env.DB.prepare("SELECT COUNT(*) AS n FROM team_match_members WHERE match_id=? AND team_id=?").bind(matchId,match.owner_team_id).first(),env.DB.prepare("SELECT COUNT(*) AS n FROM team_match_members WHERE match_id=? AND team_id=?").bind(matchId,match.opponent_team_id).first()]);
        if(!Number(a?.n||0)||!Number(b?.n||0))return json({error:"هر دو گروه باید دست‌کم یک شرکت‌کننده داشته باشند."},409,responseOrigin);
        await env.DB.prepare("UPDATE team_matches SET status='active',ends_at=? WHERE id=? AND status='waiting'").bind(now()+match.duration_seconds,matchId).run();
        return json({ok:true},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="answer"){
        const data=await readBody(request),index=Number(data.questionIndex),choice=Number(data.selectedIndex);let questions=[];try{questions=JSON.parse(match.questions_json||"[]")}catch(_){}
        if(match.status!=="active"||match.ends_at<=now())return json({error:"زمان این رقابت پایان یافته است."},409,responseOrigin);
        if(mine.team_id!==match.owner_team_id&&mine.team_id!==match.opponent_team_id)return json({error:"عضویت تو در یکی از دو گروه شرکت‌کننده معتبر نیست."},403,responseOrigin);
        if(!Number.isInteger(index)||index<0||index>=questions.length||!Number.isInteger(choice)||choice<0||choice>3)return json({error:"پاسخ انتخاب‌شده معتبر نیست."},400,responseOrigin);
        const correct=choice===questions[index].correctIndex;
        const saved=await env.DB.prepare("INSERT OR IGNORE INTO team_match_answers(match_id,user_id,question_index,selected_index,is_correct,created_at) VALUES(?,?,?,?,?,?)").bind(matchId,user.id,index,choice,correct?1:0,now()).run();
        if(!saved.meta?.changes)return json({error:"پاسخ این سؤال قبلاً ثبت شده است."},409,responseOrigin);
        await env.DB.prepare("UPDATE team_match_members SET score=score+?,answered_count=answered_count+1 WHERE match_id=? AND user_id=?").bind(correct?10:0,matchId,user.id).run();
        return json({ok:true,correct},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="finish"){
        if(match.owner_id!==user.id)return json({error:"فقط سازندهٔ رقابت می‌تواند آن را پایان دهد."},403,responseOrigin);
        await env.DB.prepare("UPDATE team_matches SET status='finished' WHERE id=? AND status='active'").bind(matchId).run();return json({ok:true},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="leave"){
        if(match.status!=="waiting")return json({error:"پس از شروع رقابت امکان خروج وجود ندارد."},409,responseOrigin);
        if(match.owner_id===user.id)await env.DB.prepare("DELETE FROM team_matches WHERE id=?").bind(matchId).run();
        else await env.DB.prepare("DELETE FROM team_match_members WHERE match_id=? AND user_id=?").bind(matchId,user.id).run();
        return json({ok:true},200,responseOrigin);
      }
    }
    // D1-polled multiplayer rooms
    if(path==="/rooms"&&request.method==="GET"){
      const rows=await env.DB.prepare(`
        SELECT r.id,
          CASE WHEN mine.user_id IS NOT NULL THEN r.join_code ELSE NULL END AS join_code,
          r.title,r.status,r.duration_seconds,r.created_at,
          COUNT(m.user_id) AS players,
          CASE WHEN mine.user_id IS NOT NULL THEN 1 ELSE 0 END AS is_member
        FROM rooms r
        LEFT JOIN room_members m ON m.room_id=r.id
        LEFT JOIN room_members mine ON mine.room_id=r.id AND mine.user_id=?
        WHERE r.status IN ('waiting','active')
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 30
      `).bind(user.id).all();
      return json({items:rows.results||[]},200,responseOrigin);
    }
    if(path==="/rooms"&&request.method==="POST"){
      const data=await readBody(request),title=text(data.title||"رقابت الگوریتم",60),duration=Math.max(60,Math.min(1800,Number(data.durationSeconds)||300));
      const questions=Array.isArray(data.questions)?data.questions.slice(0,30):[];
      if(questions.length<3)return json({error:"برای ساخت رقابت دست‌کم ۳ سؤال لازم است."},400,responseOrigin);
      const cleanQuestions=questions.map((q,i)=>({id:text(q.id||String(i),40),prompt:text(q.prompt,600),options:Array.isArray(q.options)?q.options.slice(0,4).map(x=>text(x,240)):[],correctIndex:Number(q.correctIndex),explanation:text(q.explanation,1200)}));
      if(cleanQuestions.some(q=>!q.prompt||q.options.length!==4||q.options.some(x=>!x)||new Set(q.options).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3))return json({error:"ساختار یکی از سؤال‌ها معتبر نیست."},400,responseOrigin);
      const id=crypto.randomUUID(),code=randomHex(3).toUpperCase(),created=now();
      await env.DB.prepare("INSERT INTO rooms(id,join_code,title,owner_id,status,questions_json,duration_seconds,created_at,ends_at) VALUES(?,?,?,?,'waiting',?,?,?,0)").bind(id,code,title,user.id,JSON.stringify(cleanQuestions),duration,created).run();
      await env.DB.prepare("INSERT INTO room_members(room_id,user_id,score,answered_count) VALUES(?,?,0,0)").bind(id,user.id).run();
      return json({id,code},201,responseOrigin);
    }
    if(path==="/rooms/join"&&request.method==="POST"){
      const data=await readBody(request),code=text(data.code,12).toUpperCase();
      const room=await env.DB.prepare("SELECT id,status FROM rooms WHERE join_code=?").bind(code).first();
      if(!room)return json({error:"اتاقی با این کد پیدا نشد."},404,responseOrigin);
      if(room.status!=="waiting")return json({error:"این رقابت شروع شده یا پایان یافته است."},409,responseOrigin);
      const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM room_members WHERE room_id=?").bind(room.id).first();
      if(Number(count?.n||0)>=20)return json({error:"ظرفیت اتاق (۲۰ نفر) تکمیل شده است."},409,responseOrigin);
      await env.DB.prepare("INSERT OR IGNORE INTO room_members(room_id,user_id,score,answered_count) VALUES(?,?,0,0)").bind(room.id,user.id).run();
      return json({id:room.id},200,responseOrigin);
    }
    const roomRoute=path.match(/^\/rooms\/([a-f0-9-]+)(?:\/(start|answer|leave|finish))?$/i);
    if(roomRoute){
      const [,roomId,action]=roomRoute;
      if(request.method==="GET"&&!action){
        const room=await getRoom(roomId,user,env);if(!room)return json({error:"اتاق پیدا نشد."},404,responseOrigin);if(room.forbidden)return json({error:"ابتدا باید عضو اتاق شوی."},403,responseOrigin);return json({room},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="start"){
        const room=await env.DB.prepare("SELECT owner_id,status,duration_seconds FROM rooms WHERE id=?").bind(roomId).first();
        if(!room)return json({error:"اتاق پیدا نشد."},404,responseOrigin);
        if(room.owner_id!==user.id)return json({error:"فقط سازندهٔ اتاق می‌تواند رقابت را شروع کند."},403,responseOrigin);
        if(room.status!=="waiting")return json({error:"وضعیت اتاق اجازهٔ شروع نمی‌دهد."},409,responseOrigin);
        const count=await env.DB.prepare("SELECT COUNT(*) AS n FROM room_members WHERE room_id=?").bind(roomId).first();if(Number(count?.n||0)<2)return json({error:"برای شروع رقابت دست‌کم دو شرکت‌کننده لازم است."},409,responseOrigin);
        await env.DB.prepare("UPDATE rooms SET status='active',ends_at=? WHERE id=? AND status='waiting'").bind(now()+room.duration_seconds,roomId).run();
        return json({ok:true},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="finish"){
        const room=await env.DB.prepare("SELECT owner_id,status FROM rooms WHERE id=?").bind(roomId).first();
        if(!room)return json({error:"اتاق پیدا نشد."},404,responseOrigin);
        if(room.owner_id!==user.id)return json({error:"فقط سازندهٔ اتاق می‌تواند رقابت را پایان دهد."},403,responseOrigin);
        if(room.status!=="active")return json({error:"این رقابت فعال نیست."},409,responseOrigin);
        await env.DB.prepare("UPDATE rooms SET status='finished' WHERE id=?").bind(roomId).run();
        return json({ok:true},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="answer"){
        const data=await readBody(request),index=Number(data.questionIndex),choice=Number(data.selectedIndex);
        const row=await env.DB.prepare("SELECT status,questions_json,ends_at FROM rooms WHERE id=?").bind(roomId).first();
        if(!row)return json({error:"اتاق پیدا نشد."},404,responseOrigin);
        if(row.status!=="active"||row.ends_at<=now())return json({error:"زمان این رقابت پایان یافته است."},409,responseOrigin);
        const member=await env.DB.prepare("SELECT user_id FROM room_members WHERE room_id=? AND user_id=?").bind(roomId,user.id).first();if(!member)return json({error:"عضو این اتاق نیستی."},403,responseOrigin);
        let questions=[];try{questions=JSON.parse(row.questions_json||"[]")}catch(_){}
        if(!Number.isInteger(index)||index<0||index>=questions.length||!Number.isInteger(choice)||choice<0||choice>3)return json({error:"پاسخ انتخاب‌شده معتبر نیست."},400,responseOrigin);
        const q=questions[index],correct=choice===q.correctIndex;
        const saved=await env.DB.prepare("INSERT OR IGNORE INTO room_answers(room_id,user_id,question_index,selected_index,is_correct,created_at) VALUES(?,?,?,?,?,?)").bind(roomId,user.id,index,choice,correct?1:0,now()).run();
        if(!saved.meta?.changes)return json({error:"پاسخ این سؤال قبلاً ثبت شده است."},409,responseOrigin);
        await env.DB.prepare("UPDATE room_members SET score=score+?,answered_count=answered_count+1 WHERE room_id=? AND user_id=?").bind(correct?10:0,roomId,user.id).run();
        const done=await env.DB.prepare("SELECT COUNT(*) AS n FROM room_answers WHERE room_id=? AND user_id=?").bind(roomId,user.id).first();
        return json({ok:true,correct,answered:Number(done?.n||0),total:questions.length},200,responseOrigin);
      }
      if(request.method==="POST"&&action==="leave"){
        const room=await env.DB.prepare("SELECT owner_id,status FROM rooms WHERE id=?").bind(roomId).first();
        if(!room)return json({ok:true},200,responseOrigin);
        if(room.status==="waiting")await env.DB.prepare("DELETE FROM room_members WHERE room_id=? AND user_id=?").bind(roomId,user.id).run();
        return json({ok:true},200,responseOrigin);
      }
    }
    // Reports, notifications and admin panel
    if(path==="/reports"&&request.method==="POST"){
      const data=await readBody(request),reason=text(data.reason,500),target=text(data.targetUserId,64),roomId=text(data.roomId,64);
      if(!reason)return json({error:"شرح گزارش را بنویس."},400,responseOrigin);
      await env.DB.prepare("INSERT INTO reports(id,reporter_id,target_user_id,room_id,reason,status,created_at) VALUES(?,?,?,?,?,'open',?)").bind(crypto.randomUUID(),user.id,target||null,roomId||null,reason,now()).run();
      return json({ok:true},201,responseOrigin);
    }
    if(path==="/notifications"&&request.method==="GET"){
      const rows=await env.DB.prepare("SELECT id,kind,payload_json,read_at,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(user.id).all();
      return json({items:rows.results||[]},200,responseOrigin);
    }
    const notificationRead=path.match(/^\/notifications\/([a-f0-9-]+)\/read$/i);
    if(notificationRead&&request.method==="PATCH"){
      await env.DB.prepare("UPDATE notifications SET read_at=? WHERE id=? AND user_id=?").bind(now(),notificationRead[1],user.id).run();
      return json({ok:true},200,responseOrigin);
    }
    if(path.startsWith("/admin/")){
      const denied=await requireAdmin(user,env,responseOrigin);if(denied)return denied;
      if(path==="/admin/overview"&&request.method==="GET"){
        const [users,active,rooms,reports,questions]=await Promise.all([
          env.DB.prepare("SELECT COUNT(*) AS n FROM users").first(),env.DB.prepare("SELECT COUNT(*) AS n FROM sessions WHERE expires_at>?").bind(now()).first(),
          env.DB.prepare("SELECT COUNT(*) AS n FROM rooms WHERE status IN ('waiting','active')").first(),env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE status='open'").first(),
          env.DB.prepare("SELECT COUNT(*) AS n FROM custom_content WHERE kind='question'").first()
        ]);
        return json({users:users.n,activeSessions:active.n,activeRooms:rooms.n,openReports:reports.n,customQuestions:questions.n},200,responseOrigin);
      }
      if(path==="/admin/users"&&request.method==="GET"){
        const q=text(url.searchParams.get("q"),80);const rows=await env.DB.prepare("SELECT u.id,u.email,u.created_at,p.display_name,p.avatar,p.total_xp,p.is_banned FROM users u JOIN user_profiles p ON p.user_id=u.id WHERE u.email LIKE ? OR p.display_name LIKE ? ORDER BY u.created_at DESC LIMIT 100").bind("%"+q+"%","%"+q+"%").all();
        return json({items:rows.results||[]},200,responseOrigin);
      }
      const userAdmin=path.match(/^\/admin\/users\/([a-f0-9-]+)\/(ban|unban)$/i);
      if(userAdmin&&request.method==="POST"){
        if(userAdmin[1]===user.id)return json({error:"نمی‌توانی حساب خودت را مسدود کنی."},400,responseOrigin);
        await env.DB.prepare("UPDATE user_profiles SET is_banned=? WHERE user_id=?").bind(userAdmin[2]==="ban"?1:0,userAdmin[1]).run();
        if(userAdmin[2]==="ban")await env.DB.prepare("DELETE FROM sessions WHERE user_id=?").bind(userAdmin[1]).run();
        return json({ok:true},200,responseOrigin);
      }
      if(path==="/admin/content"&&request.method==="GET"){
        const rows=await env.DB.prepare("SELECT id,kind,chapter_key,title,body,metadata_json,published,updated_at FROM custom_content ORDER BY updated_at DESC LIMIT 300").all();return json({items:rows.results||[]},200,responseOrigin);
      }
      if(path==="/admin/content"&&request.method==="POST"){
        const data=await readBody(request),kind=["lesson","question","announcement","resource"].includes(data.kind)?data.kind:"lesson",title=text(data.title,140),bodyText=text(data.body,12000),chapter=text(data.chapterKey,60);
        if(!title||!bodyText)return json({error:"عنوان و متن محتوا ضروری است."},400,responseOrigin);
        if(kind==="question"){let q;try{q=JSON.parse(bodyText)}catch(_){return json({error:"ساختار سؤال باید JSON معتبر باشد."},400,responseOrigin)}if(!q.prompt||!Array.isArray(q.options)||q.options.length!==4||q.options.some(x=>!String(x).trim())||new Set(q.options.map(String)).size!==4||!Number.isInteger(q.correctIndex)||q.correctIndex<0||q.correctIndex>3)return json({error:"سؤال باید متن، چهار گزینهٔ غیرتکراری و پاسخ درست از ۰ تا ۳ داشته باشد."},400,responseOrigin);}
        const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO custom_content(id,kind,chapter_key,title,body,metadata_json,published,created_by,updated_at) VALUES(?,?,?,?,?,?,?, ?,CURRENT_TIMESTAMP)").bind(id,kind,chapter,title,bodyText,JSON.stringify(data.metadata||{}),data.published===false?0:1,user.id).run();
        return json({ok:true,id},201,responseOrigin);
      }
      const contentAdmin=path.match(/^\/admin\/content\/([a-f0-9-]+)$/i);
      if(contentAdmin&&request.method==="PUT"){
        const data=await readBody(request),title=text(data.title,140),bodyText=text(data.body,12000);
        if(!title||!bodyText)return json({error:"عنوان و متن محتوا ضروری است."},400,responseOrigin);
        await env.DB.prepare("UPDATE custom_content SET title=?,body=?,published=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(title,bodyText,data.published===false?0:1,contentAdmin[1]).run();return json({ok:true},200,responseOrigin);
      }
      if(contentAdmin&&request.method==="DELETE"){
        await env.DB.prepare("DELETE FROM custom_content WHERE id=?").bind(contentAdmin[1]).run();return json({ok:true},200,responseOrigin);
      }
      if(path==="/admin/reports"&&request.method==="GET"){
        const rows=await env.DB.prepare("SELECT * FROM reports ORDER BY created_at DESC LIMIT 200").all();return json({items:rows.results||[]},200,responseOrigin);
      }
      const reportAdmin=path.match(/^\/admin\/reports\/([a-f0-9-]+)\/close$/i);
      if(reportAdmin&&request.method==="POST"){
        await env.DB.prepare("UPDATE reports SET status='closed',closed_at=? WHERE id=?").bind(now(),reportAdmin[1]).run();return json({ok:true},200,responseOrigin);
      }
      if(path==="/admin/announcements"&&request.method==="POST"){
        const data=await readBody(request),title=text(data.title,140),bodyText=text(data.body,2000);if(!title||!bodyText)return json({error:"عنوان و متن اطلاعیه ضروری است."},400,responseOrigin);
        const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO custom_content(id,kind,title,body,published,created_by,updated_at) VALUES(?,'announcement',?,?,1,?,CURRENT_TIMESTAMP)").bind(id,title,bodyText,user.id).run();
        return json({ok:true,id},201,responseOrigin);
      }
    }
    return json({error:"مسیر درخواست پیدا نشد."},404,responseOrigin);
  }catch(error){
    console.error("ALGO ACADEMY API error:",error);
    return json({error:"خطای داخلی سرور رخ داد. جزئیات در گزارش‌های Worker ثبت شده است."},500,responseOrigin);
  }
}
export default { fetch:handle };
