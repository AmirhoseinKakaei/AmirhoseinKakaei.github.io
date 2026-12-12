
/* همگام‌سازی ابری ALGO ACADEMY با Cloudflare Worker + D1 */
(()=>{
'use strict';
const API_BASE='https://algo-academy-api.amir220386.workers.dev';
const TOKEN_KEY='algoCloudSession';
const DATA_KEYS=['algoCompleted','algoBeginnerNotes','algoQuizScores','algoMockExamHistory','algoDailyMission','algoXP','algoReviewDates','algoAvatar','algoSound','algoFocus'];
const $=id=>document.getElementById(id);
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
let token=localStorage.getItem(TOKEN_KEY)||'';
let busy=false;
const message=(s,good=false)=>{if($('accountMessage')){$('accountMessage').textContent=s;$('accountMessage').style.color=good?'#70dfb3':'#c5b2ff';}};
const readSnapshot=()=>{const o={};for(const k of DATA_KEYS){const v=localStorage.getItem(k);if(v!==null){try{o[k]=JSON.parse(v)}catch(_){o[k]=v}}}return o};
const writeSnapshot=o=>{if(!o||typeof o!=='object')return;for(const k of DATA_KEYS){if(Object.prototype.hasOwnProperty.call(o,k)){try{localStorage.setItem(k,JSON.stringify(o[k]))}catch(_){}}}};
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
 for(const id of ['registerBtn','loginBtn','logoutBtn','syncNowBtn'])$(id).disabled=true;
 try{await fn()}catch(e){message(e.message||'خطای نامشخص');}
 finally{busy=false;for(const id of ['registerBtn','loginBtn','logoutBtn','syncNowBtn'])$(id).disabled=false;}
}
async function authenticate(mode){
 const email=$('accountEmail').value.trim().toLowerCase(),password=$('accountPassword').value;
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw new Error('یک نشانی ایمیل معتبر وارد کن.');
 if(password.length<10)throw new Error('گذرواژه باید دست‌کم ۱۰ نویسه داشته باشد.');
 const result=await api('/auth/'+mode,'POST',{email,password});
 token=result.token;localStorage.setItem(TOKEN_KEY,token);
 setAccountState();
 if(mode==='register'){await api('/sync','PUT',{snapshot:readSnapshot()});message('حساب ساخته شد و اطلاعات این دستگاه به فضای ابری فرستاده شد.',true);}
 else{const remote=await api('/sync');if(remote.snapshot&&Object.keys(remote.snapshot).length)writeSnapshot(remote.snapshot);else await api('/sync','PUT',{snapshot:readSnapshot()});message('ورود موفق بود؛ اطلاعات حساب بارگذاری شد.',true);}
 refreshStats();
}
async function syncNow(){
 if(!token)throw new Error('برای همگام‌سازی ابری ابتدا وارد حساب شو.');
 // پس از ورود، دادهٔ ابری روی دستگاه بارگذاری می‌شود؛ دکمهٔ همگام‌سازی تغییرات همین دستگاه را ارسال می‌کند.
 await api('/sync','PUT',{snapshot:readSnapshot()});
 refreshStats();message('همگام‌سازی با موفقیت انجام شد.',true);
}
async function logout(){
 if(token){try{await api('/auth/logout','POST',{})}catch(_){}}
 token='';localStorage.removeItem(TOKEN_KEY);setAccountState();message('از حساب خارج شدی. اطلاعات محلی این دستگاه پاک نشده است.',true);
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
 const today=new Date().toISOString().slice(0,10);
 let m={};try{m=JSON.parse(localStorage.getItem('algoDailyMission')||'{}')}catch(_){}
 if(m.date!==today)m={date:today,done:false};
 $('dailyMissionText').textContent=m.done?'مأموریت امروز انجام شده است؛ فردا مأموریت تازه‌ای می‌گیری.':'یک فصل را باز کن، یک بخش را بخوان و سپس مأموریت امروز را ثبت کن.';
 $('dailyMissionDone').disabled=!!m.done;
 $('dailyMissionDone').textContent=m.done?'انجام شد ✓':'ثبت انجام مأموریت';
 $('dailyMissionDone').addEventListener('click',()=>{
  let x={date:today,done:true};localStorage.setItem('algoDailyMission',JSON.stringify(x));
  const xp=Number(localStorage.getItem('algoXP')||0)+20;localStorage.setItem('algoXP',String(xp));
  $('dailyMissionText').textContent='مأموریت امروز انجام شد؛ ۲۰ امتیاز تجربه گرفتی.';
  $('dailyMissionDone').disabled=true;$('dailyMissionDone').textContent='انجام شد ✓';refreshStats();
  if(token)syncNow().catch(()=>{});
 });
}

// تنظیمات نمایشی و بازخورد
const avatar=$('avatarChoice'),avatarView=$('profileAvatar'),soundButton=$('soundToggle'),focusButton=$('focusToggle');
try{avatar.value=JSON.parse(localStorage.getItem('algoAvatar')||'\"🧠\"')}catch(_){avatar.value='🧠'}avatarView.textContent=avatar.value;
avatar.addEventListener('change',()=>{localStorage.setItem('algoAvatar',JSON.stringify(avatar.value));avatarView.textContent=avatar.value;if(token)syncNow().catch(()=>{});});
let soundOn=localStorage.getItem('algoSound')==='true';
function updateSoundButton(){soundButton.textContent='صدای بازخورد: '+(soundOn?'روشن':'خاموش');soundButton.setAttribute('aria-pressed',String(soundOn));}
function tone(){if(!soundOn)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=660;gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.13);osc.onended=()=>ctx.close();}catch(_){}}
soundButton.addEventListener('click',()=>{soundOn=!soundOn;localStorage.setItem('algoSound',JSON.stringify(soundOn));updateSoundButton();tone();if(token)syncNow().catch(()=>{});});
let focusOn=localStorage.getItem('algoFocus')==='true';
function updateFocus(){document.body.classList.toggle('focus-mode',focusOn);focusButton.setAttribute('aria-pressed',String(focusOn));focusButton.textContent=focusOn?'خروج از حالت تمرکز':'حالت تمرکز';}
focusButton.addEventListener('click',()=>{focusOn=!focusOn;localStorage.setItem('algoFocus',JSON.stringify(focusOn));updateFocus();if(token)syncNow().catch(()=>{});});
updateSoundButton();updateFocus();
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
$('exportBackup').addEventListener('click',backup);
$('importBackup').addEventListener('change',e=>withBusy(()=>restore(e.target.files[0])));
mission();refreshStats();setAccountState();
})();
