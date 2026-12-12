
/* همگام‌سازی ابری ALGO ACADEMY با Cloudflare Worker + D1 */
(()=>{
'use strict';
const API_BASE='https://algo-academy-api.amir220386.workers.dev';
const TOKEN_KEY='algoCloudSession';
const DATA_KEYS=['algoCompleted','algoBeginnerNotes','algoQuizScores','algoMockExamHistory','algoDailyMission','algoXP','algoReviewDates','algoAvatar','algoSound','algoFocus','algoStudyPlan','algoMastery','algoQuizHistory','algoBookmarks','algoMistakes','algoXPLog','algoTheme','algoCustomProfile','algoActivityDaily','algoQuestClaims','algoSeenAnnouncements'];
const $=id=>document.getElementById(id);
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
let token=localStorage.getItem(TOKEN_KEY)||'';
let revision=0;
let busy=false,syncInFlight=false,syncQueued=false;
const message=(s,good=false)=>{if($('accountMessage')){$('accountMessage').textContent=s;$('accountMessage').style.color=good?'#70dfb3':'#c5b2ff';}};
const readSnapshot=()=>{const o={};for(const k of DATA_KEYS){const v=localStorage.getItem(k);if(v!==null){try{o[k]=JSON.parse(v)}catch(_){o[k]=v}}}return o};
const writeSnapshot=o=>{if(!o||typeof o!=='object')return;for(const k of DATA_KEYS){if(Object.prototype.hasOwnProperty.call(o,k)){try{localStorage.setItem(k,JSON.stringify(o[k]))}catch(_){}}}window.dispatchEvent(new Event('algo:data'));};
async function api(path,method='GET',body=null){
 const headers={'Accept':'application/json'};
 if(body!==null)headers['Content-Type']='application/json';
 if(token)headers.Authorization='Bearer '+token;
 let response;
 try{response=await fetch(API_BASE+path,{method,headers,body:body===null?undefined:JSON.stringify(body),mode:'cors',cache:'no-store'});}
 catch(e){throw new Error('ارتباط با سرور برقرار نشد. اینترنت و نشانی سرویس را بررسی کن.');}
 let data={};try{data=await response.json()}catch(_){}
 if(!response.ok)throw new Error(data.error||'درخواست ناموفق بود ('+response.status+').');
 return data;
}
function notifyAuth(){window.dispatchEvent(new Event('algo:auth'));}
async function requestSync(){if(!token)return;if(busy||syncInFlight){syncQueued=true;return;}syncInFlight=true;try{await syncNow()}catch(e){message(e.message)}finally{syncInFlight=false;if(syncQueued){syncQueued=false;requestSync()}}}
window.addEventListener('algo:sync-request',requestSync);
window.addEventListener('algo:activity',()=>Promise.resolve().then(requestSync));
function refreshStats(){
 const completed=JSON.parse(localStorage.getItem('algoCompleted')||'[]');
 const quizzes=JSON.parse(localStorage.getItem('algoQuizScores')||'{}');
 const exams=JSON.parse(localStorage.getItem('algoMockExamHistory')||'[]');
 $('statChapters').textContent=fa(Array.isArray(completed)?completed.length:0);
 $('statQuizzes').textContent=fa(Object.keys(quizzes||{}).length);
 $('statExams').textContent=fa(Array.isArray(exams)?exams.length:0);
 const dates=JSON.parse(localStorage.getItem('algoReviewDates')||'{}');
 const due=Object.entries(dates).filter(([,t])=>Number(t)<=Date.now()).map(([k])=>k);
 $('reviewSuggestion').textContent=due.length?'زمان مرور '+fa(due.length)+' فصل رسیده است.':'مرور فاصله‌دار فعال است؛ فصل‌های مطالعه‌شده را دوره‌ای مرور کن.';
}
function setAccountState(){
 const logged=!!token;
 $('syncState').textContent=logged?'حساب متصل':'حالت محلی';
 $('logoutBtn').hidden=!logged;
 $('loginBtn').hidden=logged;
 $('registerBtn').hidden=logged;
 $('accountPassword').disabled=logged;
 $('accountEmail').disabled=logged;
 if(logged)message('حساب متصل است. برای ارسال یا دریافت آخرین پیشرفت، همگام‌سازی را بزن.',true);
}
async function withBusy(fn){
 if(busy)return;busy=true;
 for(const id of ['registerBtn','loginBtn','logoutBtn','syncNowBtn','changePasswordBtn','makeRecoveryCode','recoverAccountBtn'])$(id).disabled=true;
 try{await fn()}catch(e){message(e.message||'خطای نامشخص');}
 finally{busy=false;for(const id of ['registerBtn','loginBtn','logoutBtn','syncNowBtn','changePasswordBtn','makeRecoveryCode','recoverAccountBtn'])$(id).disabled=false;if(syncQueued){syncQueued=false;requestSync();}}
}
async function authenticate(mode){
 const email=$('accountEmail').value.trim().toLowerCase(),password=$('accountPassword').value;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('یک نشانی ایمیل معتبر وارد کن.');
 if(password.length<10)throw new Error('گذرواژه باید دست‌کم ۱۰ نویسه داشته باشد.');
 const result=await api('/auth/'+mode,'POST',{email,password});
 token=result.token;localStorage.setItem(TOKEN_KEY,token);revision=0;setAccountState();
 if(mode==='register'){
  const saved=await api('/sync','PUT',{snapshot:readSnapshot(),baseRevision:0});revision=saved.revision||1;
  message('حساب ساخته شد و اطلاعات این دستگاه به فضای ابری فرستاده شد.',true);
 }else{
  const remote=await api('/sync');revision=Number(remote.revision||0);
  if(remote.snapshot&&Object.keys(remote.snapshot).length){writeSnapshot(mergeSnapshots(remote.snapshot,readSnapshot()));}
  const saved=await api('/sync','PUT',{snapshot:readSnapshot(),baseRevision:revision});revision=saved.revision||revision+1;
  message('ورود موفق بود؛ پیشرفت دستگاه و فضای ابری با هم ادغام شد.',true);
 }
 refreshStats();window.dispatchEvent(new Event('algo:data'));notifyAuth();
}
function mergeSnapshots(remote,local){
 const out={...remote};
 for(const k of ['algoXP'])out[k]=Math.max(Number(remote[k]||0),Number(local[k]||0));
 for(const k of ['algoCompleted','algoBookmarks'])out[k]=[...new Set([...(Array.isArray(remote[k])?remote[k]:[]),...(Array.isArray(local[k])?local[k]:[])])];
 for(const k of ['algoBeginnerNotes','algoQuizScores','algoReviewDates','algoMastery'])out[k]={...(remote[k]||{}),...(local[k]||{})};
 for(const k of ['algoMockExamHistory','algoQuizHistory','algoMistakes','algoXPLog'])out[k]=[...(Array.isArray(remote[k])?remote[k]:[]),...(Array.isArray(local[k])?local[k]:[])].filter((x,i,a)=>a.findIndex(y=>JSON.stringify(y)===JSON.stringify(x))===i).sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,200);
 for(const k of ['algoAvatar','algoSound','algoFocus','algoStudyPlan','algoDailyMission','algoTheme','algoCustomProfile'])if(local[k]!==undefined)out[k]=local[k];
 const rDaily=remote.algoActivityDaily||{},lDaily=local.algoActivityDaily||{},daily={};
 for(const day of new Set([...Object.keys(rDaily),...Object.keys(lDaily)])){daily[day]={};for(const key of ['lesson','quiz','exam'])daily[day][key]=Math.max(Number(rDaily[day]?.[key]||0),Number(lDaily[day]?.[key]||0));}
 out.algoActivityDaily=daily;
 const rClaims=remote.algoQuestClaims||{},lClaims=local.algoQuestClaims||{},claims={};
 for(const day of new Set([...Object.keys(rClaims),...Object.keys(lClaims)]))claims[day]=[...new Set([...(Array.isArray(rClaims[day])?rClaims[day]:[]),...(Array.isArray(lClaims[day])?lClaims[day]:[])])];
 out.algoQuestClaims=claims;
 out.algoSeenAnnouncements=[...new Set([...(remote.algoSeenAnnouncements||[]),...(local.algoSeenAnnouncements||[])])].slice(-100);
 return out;
}
async function syncNow(){
 if(!token)throw new Error('برای همگام‌سازی ابری ابتدا وارد حساب شو.');
 try{
  const saved=await api('/sync','PUT',{snapshot:readSnapshot(),baseRevision:revision});
  revision=Number(saved.revision||revision+1);refreshStats();message('همگام‌سازی با موفقیت انجام شد.',true);
 }catch(error){
  if(error.message&&error.message.includes('پیشرفت در دستگاه دیگری')){
   const remote=await api('/sync');revision=Number(remote.revision||0);
   writeSnapshot(mergeSnapshots(remote.snapshot||{},readSnapshot()));
   const saved=await api('/sync','PUT',{snapshot:readSnapshot(),baseRevision:revision});revision=Number(saved.revision||revision+1);
   refreshStats();message('تغییرات دو دستگاه ادغام و همگام‌سازی شدند.',true);return;
  }
  throw error;
 }
}
async function logout(){
 if(token){try{await api('/auth/logout','POST',{})}catch(_){}}
 token='';localStorage.removeItem(TOKEN_KEY);$('recoveryCodeDisplay').value='';$('copyRecoveryCode').disabled=true;setAccountState();message('از حساب خارج شدی. اطلاعات محلی این دستگاه پاک نشده است.',true);notifyAuth();
}
async function validateSession(){
 if(!token){setAccountState();return}
 try{await api('/auth/me');setAccountState();const remote=await api('/sync');revision=Number(remote.revision||0);const merged=mergeSnapshots(remote.snapshot||{},readSnapshot());const differs=JSON.stringify(merged)!==JSON.stringify(remote.snapshot||{});if(Object.keys(remote.snapshot||{}).length)writeSnapshot(merged);if(differs)window.dispatchEvent(new Event('algo:sync-request'));refreshStats();}
 catch(error){
  const invalid=/\b(401|403)\b|نشست معتبر نیست|امکان ورود ندارد/.test(String(error?.message||''));
  if(invalid){token='';localStorage.removeItem(TOKEN_KEY);revision=0;setAccountState();message('نشست قبلی معتبر نبود؛ اطلاعات محلی تو حفظ شده است.');}
  else{setAccountState();message('فعلاً سرور در دسترس نیست؛ نشست و اطلاعات محلی حفظ شدند و می‌توانی بعداً دوباره همگام‌سازی کنی.');}
 }
 finally{notifyAuth();}
}

function backup(){
 const payload={app:'ALGO ACADEMY',version:2,createdAt:new Date().toISOString(),data:readSnapshot()};
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='algo-academy-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();URL.revokeObjectURL(url);
 message('نسخهٔ پشتیبان آماده شد.',true);
}
async function restore(file){
 if(!file)return;
 if(file.size>5*1024*1024)throw new Error('حجم فایل پشتیبان بیش از ۵ مگابایت است.');
 const obj=JSON.parse(await file.text());
 if(!obj||obj.app!=='ALGO ACADEMY'||!obj.data||typeof obj.data!=='object')throw new Error('این فایل، نسخهٔ پشتیبان معتبر آکادمی نیست.');
 if(!confirm('اطلاعات فعلی با اطلاعات داخل فایل پشتیبان جایگزین شود؟'))return;
 writeSnapshot(obj.data);refreshStats();message('بازیابی انجام شد. برای ذخیرهٔ نسخهٔ بازیابی‌شده در ابر، همگام‌سازی را بزن.',true);
}
function mission(){
 const now=new Date();const today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
 let m={};try{m=JSON.parse(localStorage.getItem('algoDailyMission')||'{}')}catch(_){}
 if(m.date!==today)m={date:today,done:false};
 $('dailyMissionText').textContent=m.done?'مأموریت امروز انجام شده است؛ فردا مأموریت تازه‌ای می‌گیری.':'یک فصل را باز کن، یک بخش را بخوان و سپس مأموریت امروز را ثبت کن.';
 const activity=JSON.parse(localStorage.getItem('algoActivityDaily')||'{}')[today]||{};
 const hasActivity=Number(activity.lesson||0)+Number(activity.quiz||0)>0;
 $('dailyMissionDone').disabled=!!m.done||!hasActivity;
 $('dailyMissionDone').textContent=m.done?'انجام شد ✓':hasActivity?'ثبت انجام مأموریت':'ابتدا یک درس یا آزمون را کامل کن';
 $('dailyMissionText').textContent=m.done?'مأموریت امروز انجام شده است؛ فردا مأموریت تازه‌ای می‌گیری.':hasActivity?'فعالیت آموزشی امروز ثبت شده؛ حالا مأموریت را تکمیل کن.':'برای تکمیل مأموریت امروز، یک درس را کامل کن یا یک آزمون بده.';
 $('dailyMissionDone').onclick=()=>{
  const current=JSON.parse(localStorage.getItem('algoActivityDaily')||'{}')[today]||{};
  if(!(Number(current.lesson||0)+Number(current.quiz||0)>0)){message('ابتدا یک درس را کامل کن یا یک آزمون بده.');return;}
  let x={date:today,done:true};localStorage.setItem('algoDailyMission',JSON.stringify(x));
  const xp=Number(localStorage.getItem('algoXP')||0)+20;localStorage.setItem('algoXP',String(xp));
  const log=JSON.parse(localStorage.getItem('algoXPLog')||'[]');log.unshift({date:new Date().toISOString(),points:20,reason:'تکمیل مأموریت روزانه'});localStorage.setItem('algoXPLog',JSON.stringify(log.slice(0,100)));
  $('dailyMissionText').textContent='مأموریت امروز انجام شد؛ ۲۰ امتیاز تجربه گرفتی.';
  $('dailyMissionDone').disabled=true;$('dailyMissionDone').textContent='انجام شد ✓';refreshStats();window.dispatchEvent(new Event('algo:data'));
  if(token)window.dispatchEvent(new Event('algo:sync-request'));
 };
 if(!window.__algoMissionListener){window.__algoMissionListener=true;window.addEventListener('algo:activity',()=>Promise.resolve().then(mission));}
}

// تنظیمات نمایشی و بازخورد
const avatar=$('avatarChoice'),avatarView=$('profileAvatar'),soundButton=$('soundToggle'),focusButton=$('focusToggle');
try{avatar.value=JSON.parse(localStorage.getItem('algoAvatar')||'\"🧠\"')}catch(_){avatar.value='🧠'}avatarView.textContent=avatar.value;
avatar.addEventListener('change',()=>{localStorage.setItem('algoAvatar',JSON.stringify(avatar.value));avatarView.textContent=avatar.value;if(token)window.dispatchEvent(new Event('algo:sync-request'));});
let soundOn=localStorage.getItem('algoSound')==='true';
function updateSoundButton(){soundButton.textContent='صدای بازخورد: '+(soundOn?'روشن':'خاموش');soundButton.setAttribute('aria-pressed',String(soundOn));}
function tone(){if(!soundOn)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=660;gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.13);osc.onended=()=>ctx.close();}catch(_){}}
soundButton.addEventListener('click',()=>{soundOn=!soundOn;localStorage.setItem('algoSound',JSON.stringify(soundOn));updateSoundButton();tone();if(token)window.dispatchEvent(new Event('algo:sync-request'));});
let focusOn=localStorage.getItem('algoFocus')==='true';
function updateFocus(){document.body.classList.toggle('focus-mode',focusOn);focusButton.setAttribute('aria-pressed',String(focusOn));focusButton.textContent=focusOn?'خروج از حالت تمرکز':'حالت تمرکز';}
focusButton.addEventListener('click',()=>{focusOn=!focusOn;localStorage.setItem('algoFocus',JSON.stringify(focusOn));updateFocus();if(token)window.dispatchEvent(new Event('algo:sync-request'));});
updateSoundButton();updateFocus();
window.addEventListener('algo:data',()=>{
 try{const savedAvatar=JSON.parse(localStorage.getItem('algoAvatar')||'"🧠"');if(avatar.value!==savedAvatar){avatar.value=savedAvatar;avatarView.textContent=savedAvatar;}}catch(_){}
 soundOn=localStorage.getItem('algoSound')==='true';updateSoundButton();
 focusOn=localStorage.getItem('algoFocus')==='true';updateFocus();
});
document.addEventListener('click',event=>{
 if(event.target.closest('.deep-options button,.quiz-options button,#mockExamQuestion [data-mock-choice],#dailyMissionDone'))tone();
});
$('survivalStart').addEventListener('click',()=>{
 const count=$('mockExamCount'),minutes=$('mockExamMinutes'),start=$('mockExamStart');
 count.value='30';minutes.innerHTML='<option value="10" selected>۱۰ دقیقه</option><option value="45">۴۵ دقیقه</option><option value="75">۷۵ دقیقه</option><option value="120">۱۲۰ دقیقه</option>';
 minutes.value='10';document.querySelector('#practice').scrollIntoView({behavior:'smooth'});
 setTimeout(()=>start.click(),250);
});
$('accountOpen').addEventListener('click',()=>document.querySelector('#account').scrollIntoView({behavior:'smooth'}));
$('registerBtn').addEventListener('click',()=>withBusy(()=>authenticate('register')));
$('loginBtn').addEventListener('click',()=>withBusy(()=>authenticate('login')));
$('logoutBtn').addEventListener('click',()=>withBusy(logout));
$('syncNowBtn').addEventListener('click',()=>withBusy(syncNow));
$('makeRecoveryCode').addEventListener('click',()=>withBusy(async()=>{if(!token)throw new Error('ابتدا وارد حساب شو.');const result=await api('/auth/recovery-code','POST',{});$('recoveryCodeDisplay').value=result.recoveryCode;$('copyRecoveryCode').disabled=false;$('passwordMessage').textContent='کد تازه ساخته شد؛ همین حالا آن را در جای امن ذخیره کن. این کد فقط یک‌بار نمایش داده می‌شود.';}));
$('copyRecoveryCode').addEventListener('click',async()=>{const value=$('recoveryCodeDisplay').value;if(!value)return;try{await navigator.clipboard.writeText(value);$('passwordMessage').textContent='کد بازیابی کپی شد.'}catch(_){$('recoveryCodeDisplay').select();$('passwordMessage').textContent='کد را انتخاب کن و کپی بگیر.'}});
$('recoverAccountBtn').addEventListener('click',()=>withBusy(async()=>{const email=$('recoveryEmail').value.trim().toLowerCase(),recoveryCode=$('recoveryCode').value.trim(),newPassword=$('recoveryNewPassword').value;if(!email||!recoveryCode||newPassword.length<10)throw new Error('ایمیل، کد بازیابی و گذرواژهٔ حداقل ۱۰ نویسه‌ای را وارد کن.');const result=await api('/auth/recover','POST',{email,recoveryCode,newPassword});token='';localStorage.removeItem(TOKEN_KEY);revision=0;setAccountState();notifyAuth();$('recoveryCodeDisplay').value='';$('copyRecoveryCode').disabled=true;$('recoveryMessage').textContent=result.message||'گذرواژه بازنشانی شد.';$('accountEmail').value=email;$('accountPassword').value='';$('recoveryCode').value='';$('recoveryNewPassword').value='';$('recoveryMessage').style.color='#70dfb3';}));
$('changePasswordBtn').addEventListener('click',()=>withBusy(async()=>{if(!token)throw new Error('ابتدا وارد حساب شو.');const oldPassword=$('oldPassword').value,newPassword=$('newPassword').value;if(newPassword.length<10)throw new Error('گذرواژهٔ جدید باید دست‌کم ۱۰ نویسه باشد.');const result=await api('/auth/change-password','POST',{oldPassword,newPassword});token='';localStorage.removeItem(TOKEN_KEY);revision=0;setAccountState();$('oldPassword').value='';$('newPassword').value='';$('recoveryCodeDisplay').value='';$('copyRecoveryCode').disabled=true;$('passwordMessage').textContent=result.message||'گذرواژه تغییر کرد.';message('گذرواژه تغییر کرد؛ برای ادامه دوباره وارد شو.',true);notifyAuth()}));
$('exportBackup').addEventListener('click',backup);
$('importBackup').addEventListener('change',e=>withBusy(()=>restore(e.target.files[0])));
mission();refreshStats();setAccountState();validateSession();
})();
