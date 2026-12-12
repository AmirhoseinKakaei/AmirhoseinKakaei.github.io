/**
 * ALGO ACADEMY API — Cloudflare Worker + D1
 * D1 binding: DB
 * Variable: ALLOWED_ORIGINS=https://amirhoseinkakaei.github.io
 * Set secrets/vars in Worker Settings. Never expose any service secret in frontend.
 */
const corsHeaders = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin"
});
const json = (data, status=200, origin="") => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", ...corsHeaders(origin) }
});
const hex = bytes => [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,"0")).join("");
const randomHex = n => { const b=new Uint8Array(n); crypto.getRandomValues(b); return hex(b); };
const digest = async s => hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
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
async function body(request){
  const len=Number(request.headers.get("Content-Length")||0);
  if(len>5_500_000)throw new Error("Request body is too large");
  return await request.json();
}
async function userFor(request,env){
  const auth=request.headers.get("Authorization")||"";
  const token=auth.startsWith("Bearer ")?auth.slice(7):"";
  if(!token)return null;
  const tokenHash=await digest(token);
  const row=await env.DB.prepare(
    "SELECT users.id, users.email FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>?"
  ).bind(tokenHash,Math.floor(Date.now()/1000)).first();
  return row||null;
}
async function createSession(userId,env){
  const token=randomHex(32),tokenHash=await digest(token),expires=Math.floor(Date.now()/1000)+60*60*24*30;
  await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(tokenHash,userId,expires).run();
  return token;
}
async function handle(request,env){
  const origin=allowedOrigin(request,env);
  if(!origin)return json({error:"Origin not allowed. Add the exact GitHub Pages origin to ALLOWED_ORIGINS."},403,"null");
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers:corsHeaders(origin)});
  const url=new URL(request.url),path=url.pathname.replace(/\/+$/,"")||"/";
  if(path==="/health"&&request.method==="GET")return json({ok:true,service:"ALGO ACADEMY API",time:new Date().toISOString()},200,origin);
  if(!env.DB)return json({error:"D1 database binding DB is missing."},500,origin);
  try{
    if(path==="/auth/register"&&request.method==="POST"){
      const data=await body(request),email=String(data.email||"").trim().toLowerCase(),password=String(data.password||"");
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"ایمیل معتبر نیست."},400,origin);
      if(password.length<10||password.length>200)return json({error:"گذرواژه باید بین ۱۰ تا ۲۰۰ نویسه باشد."},400,origin);
      const existing=await env.DB.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
      if(existing)return json({error:"این ایمیل قبلاً ثبت شده است؛ وارد حساب شو."},409,origin);
      const id=crypto.randomUUID(),salt=randomHex(16),hash=await passwordHash(password,salt);
      await env.DB.prepare("INSERT INTO users(id,email,password_hash,password_salt) VALUES(?,?,?,?)").bind(id,email,hash,salt).run();
      await env.DB.prepare("INSERT INTO user_settings(user_id,settings_json) VALUES(?,?)").bind(id,"{}").run();
      await env.DB.prepare("INSERT INTO sync_meta(user_id,revision) VALUES(?,0)").bind(id).run();
      const token=await createSession(id,env);
      return json({token,user:{id,email}},201,origin);
    }
    if(path==="/auth/login"&&request.method==="POST"){
      const data=await body(request),email=String(data.email||"").trim().toLowerCase(),password=String(data.password||"");
      const row=await env.DB.prepare("SELECT id,email,password_hash,password_salt FROM users WHERE email=? COLLATE NOCASE").bind(email).first();
      if(!row)return json({error:"ایمیل یا گذرواژه نادرست است."},401,origin);
      const candidate=await passwordHash(password,row.password_salt);
      if(candidate!==row.password_hash)return json({error:"ایمیل یا گذرواژه نادرست است."},401,origin);
      const token=await createSession(row.id,env);
      return json({token,user:{id:row.id,email:row.email}},200,origin);
    }
    if(path==="/auth/logout"&&request.method==="POST"){
      const auth=request.headers.get("Authorization")||"",token=auth.startsWith("Bearer ")?auth.slice(7):"";
      if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await digest(token)).run();
      return json({ok:true},200,origin);
    }
    const user=await userFor(request,env);
    if(!user)return json({error:"برای این درخواست باید وارد حساب شوی."},401,origin);
    if(path==="/auth/me"&&request.method==="GET")return json({user},200,origin);
    if(path==="/sync"&&request.method==="GET"){
      const row=await env.DB.prepare("SELECT settings_json FROM user_settings WHERE user_id=?").bind(user.id).first();
      const meta=await env.DB.prepare("SELECT revision,updated_at FROM sync_meta WHERE user_id=?").bind(user.id).first();
      let snapshot={};try{snapshot=JSON.parse(row?.settings_json||"{}")}catch(_){}
      return json({snapshot,revision:meta?.revision||0,updatedAt:meta?.updated_at||null},200,origin);
    }
    if(path==="/sync"&&request.method==="PUT"){
      const data=await body(request),snapshot=data.snapshot;
      if(!snapshot||typeof snapshot!=="object"||Array.isArray(snapshot))return json({error:"ساختار پشتیبان معتبر نیست."},400,origin);
      const allowed=["algoCompleted","algoBeginnerNotes","algoQuizScores","algoMockExamHistory","algoDailyMission","algoXP","algoReviewDates"];
      const clean={};for(const key of allowed)if(Object.prototype.hasOwnProperty.call(snapshot,key))clean[key]=snapshot[key];
      const encoded=JSON.stringify(clean);
      if(encoded.length>5_000_000)return json({error:"حجم اطلاعات بیش از حد مجاز است."},413,origin);
      await env.DB.prepare("INSERT INTO user_settings(user_id,settings_json,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET settings_json=excluded.settings_json,updated_at=CURRENT_TIMESTAMP").bind(user.id,encoded).run();
      await env.DB.prepare("INSERT INTO sync_meta(user_id,revision,updated_at) VALUES(?,1,CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET revision=revision+1,updated_at=CURRENT_TIMESTAMP").bind(user.id).run();
      const meta=await env.DB.prepare("SELECT revision,updated_at FROM sync_meta WHERE user_id=?").bind(user.id).first();
      return json({ok:true,revision:meta.revision,updatedAt:meta.updated_at},200,origin);
    }
    return json({error:"مسیر درخواست پیدا نشد."},404,origin);
  }catch(error){
    return json({error:error?.message||"خطای داخلی سرور."},500,origin);
  }
}
export default { fetch:handle };
