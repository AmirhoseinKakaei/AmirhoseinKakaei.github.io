import fs from 'node:fs';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';

const source=fs.readFileSync('worker.js','utf8').replace('export default { fetch:handle };','export { handle };');
const {handle}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(fs.readFileSync('database/schema.sql','utf8'));
sqlite.exec(fs.readFileSync('database/schema.sql','utf8')); // Idempotence: migrations are safe to re-run.
const wrap=sql=>({sql,args:[],bind(...args){this.args=args;return this},first(){return sqlite.prepare(this.sql).get(...this.args)||null},all(){return {results:sqlite.prepare(this.sql).all(...this.args)}},run(){const r=sqlite.prepare(this.sql).run(...this.args);return {meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}}});
const DB={prepare:wrap,batch(items){sqlite.exec('BEGIN');try{const result=items.map(x=>sqlite.prepare(x.sql).run(...x.args));sqlite.exec('COMMIT');return result.map(r=>({meta:{changes:Number(r.changes)}}))}catch(e){sqlite.exec('ROLLBACK');throw e}}};
const origin='https://amirhoseinkakaei.github.io';
const env={DB,ALLOWED_ORIGINS:origin,ADMIN_EMAILS:'admin@example.com'};
let ipNo=1;
async function call(path,{method='GET',body,token,ip}={}){
 const headers={Origin:origin,'CF-Connecting-IP':ip||'192.0.2.'+(ipNo++)};
 if(body!==undefined)headers['Content-Type']='application/json';
 if(token)headers.Authorization='Bearer '+token;
 const response=await handle(new Request('https://api.test'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),env);
 let data={};try{data=await response.json()}catch(_){}
 return {status:response.status,data};
}
async function register(email){const r=await call('/auth/register',{method:'POST',body:{email,password:'CorrectHorse!42'}});assert.equal(r.status,201,JSON.stringify(r.data));return {email,token:r.data.token,id:r.data.user.id}}

const a=await register('alpha@example.com');
const b=await register('beta@example.com');
const admin=await register('admin@example.com');
const me=await call('/auth/me',{token:a.token});assert.equal(me.status,200);
const profile=await call('/profile',{method:'PUT',token:a.token,body:{displayName:'آلفا',avatar:'🧠',bio:'دانشجوی الگوریتم'}});assert.equal(profile.status,200);
const sync=await call('/sync',{method:'PUT',token:a.token,body:{snapshot:{algoXP:120,algoAvatar:'🧠',algoSound:true},baseRevision:0}});assert.equal(sync.status,200);
const conflict=await call('/sync',{method:'PUT',token:a.token,body:{snapshot:{algoXP:10},baseRevision:0}});assert.equal(conflict.status,409);
const concurrent=await Promise.all([call('/sync',{method:'PUT',token:a.token,body:{snapshot:{algoXP:121},baseRevision:1}}),call('/sync',{method:'PUT',token:a.token,body:{snapshot:{algoXP:122},baseRevision:1}})]);assert.deepEqual(concurrent.map(x=>x.status).sort(),[200,409],'Only one writer may claim a given sync revision');

const friendReq=await call('/friends',{method:'POST',token:a.token,body:{email:b.email}});assert.equal(friendReq.status,201);
const accept=await call('/friends/'+a.id+'/accept',{method:'PATCH',token:b.token,body:{}});assert.equal(accept.status,200);

const teamA=await call('/teams',{method:'POST',token:a.token,body:{name:'تیم آلفا'}});assert.equal(teamA.status,201,JSON.stringify(teamA.data));
const teamB=await call('/teams',{method:'POST',token:b.token,body:{name:'تیم بتا'}});assert.equal(teamB.status,201,JSON.stringify(teamB.data));
const questions=[0,1,2].map(i=>({id:'q'+i,prompt:'سؤال '+i,options:['الف','ب','پ','ت'],correctIndex:1,explanation:'توضیح '+i}));
const created=await call('/team-matches',{method:'POST',token:a.token,body:{teamId:teamA.data.id,title:'رقابت آزمایشی',durationSeconds:180,questions}});assert.equal(created.status,201,JSON.stringify(created.data));
const joined=await call('/team-matches/join',{method:'POST',token:b.token,body:{code:created.data.code,teamId:teamB.data.id}});assert.equal(joined.status,200,JSON.stringify(joined.data));
const started=await call('/team-matches/'+created.data.id+'/start',{method:'POST',token:a.token,body:{}});assert.equal(started.status,200,JSON.stringify(started.data));
const answer=await call('/team-matches/'+created.data.id+'/answer',{method:'POST',token:a.token,body:{questionIndex:0,selectedIndex:1}});assert.equal(answer.status,200,JSON.stringify(answer.data));assert.equal(answer.data.correct,true);
const duplicate=await call('/team-matches/'+created.data.id+'/answer',{method:'POST',token:a.token,body:{questionIndex:0,selectedIndex:1}});assert.equal(duplicate.status,409);
const match=await call('/team-matches/'+created.data.id,{token:b.token});assert.equal(match.status,200);assert.equal(match.data.match.teams.length,2);assert.equal(match.data.match.status,'active');
const teamLeaderboard=await call('/teams',{token:a.token});assert.equal(teamLeaderboard.status,200);assert.equal(teamLeaderboard.data.items.length,1);
const finish=await call('/team-matches/'+created.data.id+'/finish',{method:'POST',token:a.token,body:{}});assert.equal(finish.status,200);
const finalMatch=await call('/team-matches/'+created.data.id,{token:a.token});assert.equal(finalMatch.status,200);assert.equal(finalMatch.data.match.status,'finished');assert.ok(finalMatch.data.match.questions[0].correctIndex===1);

const room=await call('/rooms',{method:'POST',token:a.token,body:{title:'اتاق آزمایش',durationSeconds:180,questions}});assert.equal(room.status,201,JSON.stringify(room.data));
const privateRoomList=await call('/rooms',{token:admin.token});assert.equal(privateRoomList.status,200);const hiddenRoom=privateRoomList.data.items.find(x=>x.id===room.data.id);assert.ok(hiddenRoom);assert.equal(hiddenRoom.join_code,null,'Non-members must not receive a private room join code');assert.equal(hiddenRoom.is_member,0);
const roomJoin=await call('/rooms/join',{method:'POST',token:b.token,body:{code:room.data.code}});assert.equal(roomJoin.status,200);
const roomStart=await call('/rooms/'+room.data.id+'/start',{method:'POST',token:a.token,body:{}});assert.equal(roomStart.status,200);
const roomAnswer=await call('/rooms/'+room.data.id+'/answer',{method:'POST',token:b.token,body:{questionIndex:0,selectedIndex:1}});assert.equal(roomAnswer.status,200);assert.equal(roomAnswer.data.correct,true);
const roomFinish=await call('/rooms/'+room.data.id+'/finish',{method:'POST',token:a.token,body:{}});assert.equal(roomFinish.status,200);
const roomFinal=await call('/rooms/'+room.data.id,{token:b.token});assert.equal(roomFinal.status,200);assert.equal(roomFinal.data.room.status,'finished');
const notice=await call('/notifications',{token:b.token});assert.equal(notice.status,200);assert.ok(notice.data.items.some(x=>x.kind==='friend_request'));
const board=await call('/leaderboard',{token:a.token});assert.equal(board.status,200);assert.ok(board.data.items.length>=3);
const report=await call('/reports',{method:'POST',token:b.token,body:{reason:'گزارش آزمایشی'}});assert.equal(report.status,201);
const reports=await call('/admin/reports',{token:admin.token});assert.equal(reports.status,200);assert.ok(reports.data.items.some(x=>x.reason==='گزارش آزمایشی'));

const recovery=await call('/auth/recovery-code',{method:'POST',token:a.token,body:{}});assert.equal(recovery.status,200);assert.equal(recovery.data.recoveryCode.length,32);
const reset=await call('/auth/recover',{method:'POST',body:{email:a.email,recoveryCode:recovery.data.recoveryCode,newPassword:'NewPassword!84'}});assert.equal(reset.status,200,JSON.stringify(reset.data));
const oldSession=await call('/auth/me',{token:a.token});assert.equal(oldSession.status,401);
const newLogin=await call('/auth/login',{method:'POST',body:{email:a.email,password:'NewPassword!84'}});assert.equal(newLogin.status,200);
const usedAgain=await call('/auth/recover',{method:'POST',body:{email:a.email,recoveryCode:recovery.data.recoveryCode,newPassword:'AnotherPassword!84'}});assert.equal(usedAgain.status,401);

const stats=await call('/admin/overview',{token:admin.token});assert.equal(stats.status,200,JSON.stringify(stats.data));
const adminContent=await call('/admin/content',{method:'POST',token:admin.token,body:{kind:'question',title:'سؤال آزمایشی',body:JSON.stringify({prompt:'سؤال',options:['۱','۲','۳','۴'],correctIndex:0}),chapterKey:'math'}});assert.equal(adminContent.status,201,JSON.stringify(adminContent.data));
const content=await call('/content');assert.equal(content.status,200);assert.ok(content.data.items.some(x=>x.id===adminContent.data.id));

console.log('PASS: Worker integration — account lifecycle, one-time recovery, revision conflicts, profiles, friendships, team-vs-team and individual matches, duplicate-answer prevention, notifications, leaderboard, reporting, admin content and idempotent D1 schema.');
sqlite.close();
