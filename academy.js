(()=>{
const $=s=>document.querySelector(s), qAll=s=>[...document.querySelectorAll(s)], esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
const safeRead=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??f}catch(_){return f}};
const bank=window.ACADEMY_QUIZZES||{}, lessons=window.ACADEMY_CURRICULUM||{};Object.keys(window.ACADEMY_QUIZZES_EXTRA||{}).forEach(k=>{bank[k]=[...(bank[k]||[]),...window.ACADEMY_QUIZZES_EXTRA[k]]});
let currentKey=null,qi=0,score=0,answered=false,started=false,finished=false,beginnerIndex=0;
const beginner=window.ACADEMY_BEGINNER||{};
const writtenBank=window.ACADEMY_WRITTEN||{};
Object.keys(window.ACADEMY_WRITTEN_EXTRA||{}).forEach(k=>{writtenBank[k]=[...(writtenBank[k]||[]),...(window.ACADEMY_WRITTEN_EXTRA[k]||[])]});
window.ACADEMY_WRITTEN=writtenBank;
function beginnerMarkup(key){const d=beginner[key];if(!d||!d.steps)return '';return '<section class="beginner-tutor"><div class="beginner-top"><span>مسیر یادگیری از صفر مطلق</span><span id="beginnerProgress"></span></div><div class="beginner-tools"><button type="button" id="lessonFontDown" aria-label="کوچک کردن نوشته">کوچک‌تر</button><button type="button" id="lessonFontUp" aria-label="بزرگ کردن نوشته">بزرگ‌تر</button></div><h3>'+esc(d.title)+'</h3><p class="beginner-intro">'+esc(d.intro)+'</p><div class="beginner-visual">'+beginnerVisual(key)+'</div><div class="beginner-progress"><i id="beginnerProgressBar"></i></div><div id="beginnerStage"></div><div class="beginner-controls"><button type="button" class="btn btn-ghost btn-small" id="beginnerPrev">گام قبلی</button><button type="button" class="btn btn-primary btn-small" id="beginnerNext">گام بعدی</button></div><p class="beginner-note">هر مرحله توضیح می‌دهد چه شد و چرا شد. تا نفهمیدی جلو نرو.</p><div class="beginner-notes"><label for="beginnerPersonalNote">یادداشت شخصی من برای این فصل</label><textarea id="beginnerPersonalNote" rows="3" placeholder="نکته‌ها، سؤال‌ها یا چیزهایی که می‌خواهی بعداً مرور کنی..."></textarea><button type="button" class="btn btn-ghost btn-small" id="saveBeginnerNote">ذخیرهٔ یادداشت</button><span id="beginnerNoteStatus" aria-live="polite"></span></div></section>';}
function beginnerVisual(key){
const base='<svg viewBox="0 0 640 190" role="img" aria-label="نمودار آموزشی فصل" xmlns="http://www.w3.org/2000/svg">';
const node=(x,y,t,fill='#30264e')=>'<rect x="'+x+'" y="'+y+'" width="82" height="42" rx="10" fill="'+fill+'" stroke="#a98aff"/><text x="'+(x+41)+'" y="'+(y+26)+'" text-anchor="middle" fill="#f3edff" font-size="16">'+t+'</text>';
const line=(x1,y1,x2,y2)=>'<path d="M'+x1+' '+y1+' L'+x2+' '+y2+'" stroke="#8c7bb5" stroke-width="2" fill="none"/>';
let s='';
if(key==='math'){s='<text x="320" y="24" text-anchor="middle" fill="#cbbaff" font-size="16">هر مرحله نصف می‌شود</text>'+[["۱۶",65],["۸",190],["۴",315],["۲",440],["۱",565]].map(([t,x])=>node(x,75,t)).join('')+[147,272,397,522].map(x=>'<path d="M'+x+' 96 l24 0 m-7 -6 l7 6 -7 6" stroke="#6edce9" stroke-width="3" fill="none"/>').join('')+'<text x="320" y="160" text-anchor="middle" fill="#a99bc7" font-size="14">۴ بار نصف‌کردن ← log₂۱۶ = ۴</text>';}
else if(key==='recursion'){s=line(320,56,180,118)+line(320,56,460,118)+node(279,20,'T(n)')+node(125,118,'T(n−۱)')+node(419,118,'T(n−۱)')+'<text x="320" y="177" text-anchor="middle" fill="#a99bc7" font-size="14">دو مسئلهٔ کوچک‌تر + یک حرکت</text>';}
else if(key==='master'){s=node(279,10,'n')+line(320,52,180,90)+line(320,52,460,90)+node(139,90,'n/۲')+node(419,90,'n/۲')+line(180,132,110,155)+line(180,132,250,155)+line(460,132,390,155)+line(460,132,530,155)+'<text x="320" y="180" text-anchor="middle" fill="#a99bc7" font-size="13">هزینهٔ هر سطح با هم جمع می‌شود</text>';}
else if(key==='trees'){s=line(320,50,190,112)+line(320,50,450,112)+line(190,152,125,175)+line(190,152,255,175)+node(279,8,'۸')+node(149,112,'۳')+node(409,112,'۱۰')+'<text x="320" y="183" text-anchor="middle" fill="#a99bc7" font-size="12">چپ کوچک‌تر ← ریشه ← راست بزرگ‌تر</text>';}
else if(key==='list'){s=[["۱۲",65],["۱۸",205],["۲۵",345],["پایان",485]].map(([t,x])=>node(x,70,t)).join('')+[147,287,427].map(x=>'<path d="M'+x+' 91 h45 m-8 -7 l8 7 -8 7" stroke="#6edce9" stroke-width="3" fill="none"/>').join('')+'<text x="320" y="155" text-anchor="middle" fill="#a99bc7" font-size="14">هر گره نشانی گرهٔ بعدی را نگه می‌دارد</text>';}
else if(key==='graphs'||key==='mst'){s=line(170,70,320,40)+line(170,70,220,145)+line(320,40,470,70)+line(320,40,370,145)+line(220,145,370,145)+line(470,70,370,145)+[['A',170,70],['B',320,40],['C',470,70],['D',220,145],['E',370,145]].map(([t,x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="20" fill="#30264e" stroke="'+(key==='mst'?'#65d9ad':'#a98aff')+'" stroke-width="3"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#fff" font-size="14">'+t+'</text>').join('')+'<text x="320" y="184" text-anchor="middle" fill="#a99bc7" font-size="13">'+(key==='mst'?'یال‌های سبز: اتصال‌های انتخابی':'رأس‌ها نقطه‌اند و یال‌ها ارتباط‌ها')+'</text>';}
else if(key==='matrix'){s='<text x="320" y="27" text-anchor="middle" fill="#cbbaff" font-size="15">A(۱۰×۳۰)   B(۳۰×۵)   C(۵×۶۰)</text>'+node(65,65,'AB')+node(279,65,'× C')+node(493,65,'۴۵۰۰')+'<path d="M150 86 H270 M360 86 H480" stroke="#6edce9" stroke-width="3"/><text x="320" y="150" text-anchor="middle" fill="#a99bc7" font-size="14">پرانتزگذاری، اندازهٔ حاصل میانی را تغییر می‌دهد</text>';}
else if(key==='catalan'){s='<text x="320" y="38" text-anchor="middle" fill="#cbbaff" font-size="16">تعداد شکل‌های متفاوت BST</text>'+[['n=۰',90,'۱'],['n=۱',235,'۱'],['n=۲',380,'۲'],['n=۳',525,'۵']].map(([t,x,v])=>node(x,75,t+' : '+v)).join('')+'<text x="320" y="158" text-anchor="middle" fill="#a99bc7" font-size="14">۱، ۱، ۲، ۵، ۱۴، ۴۲، ...</text>';}
else if(key==='paths'){s='<text x="160" y="28" text-anchor="middle" fill="#cbbaff" font-size="15">ماتریس A</text><text x="480" y="28" text-anchor="middle" fill="#cbbaff" font-size="15">A²: راه‌های دو یالی</text>'+node(80,60,'۰ ۱ ۰')+node(80,112,'۱ ۰ ۱')+node(400,60,'۱ ۰ ۱')+node(400,112,'۰ ۲ ۰')+'<path d="M250 100 H365 l-10 -8 m10 8 -10 8" stroke="#6edce9" stroke-width="3" fill="none"/>';}
else if(key==='sorting'){s='<text x="320" y="25" text-anchor="middle" fill="#cbbaff" font-size="15">مرتب‌سازی: از کوچک به بزرگ</text>'+[4,1,3,2].map((v,i)=>'<rect x="'+(145+i*90)+'" y="'+(145-v*22)+'" width="54" height="'+(v*22)+'" rx="6" fill="#8f75e8"/><text x="'+(172+i*90)+'" y="165" text-anchor="middle" fill="#fff" font-size="14">'+v+'</text>').join('')+'<text x="320" y="188" text-anchor="middle" fill="#a99bc7" font-size="12">۱، ۲، ۳، ۴</text>';}
else{s=node(279,70,'داده')+'<text x="320" y="145" text-anchor="middle" fill="#a99bc7" font-size="14">داده ← روش حل ← بررسی پاسخ</text>';}
return base+s+'</svg>';
}
function paintBeginner(){const d=beginner[currentKey];if(!d||!d.steps)return;const st=d.steps[beginnerIndex];$('#beginnerProgress').textContent='گام '+fa(beginnerIndex+1)+' از '+fa(d.steps.length);$('#beginnerProgressBar').style.width=((beginnerIndex+1)/d.steps.length*100)+'%';$('#beginnerStage').innerHTML='<div class="beginner-step-title">'+esc(st.title)+'</div><div class="beginner-card"><b>اول تصورش کن</b><p>'+esc(st.story)+'</p></div><div class="beginner-card beginner-action"><b>حالا چه اتفاقی می‌افتد؟</b><p>'+esc(st.action)+'</p></div><div class="beginner-card beginner-why"><b>چرا این اتفاق افتاد؟</b><p>'+esc(st.why)+'</p></div><div class="beginner-card beginner-result"><b>پس نتیجه چیست؟</b><p>'+esc(st.result)+'</p></div><div class="beginner-check"><b>خودت امتحان کن</b><p>'+esc(st.check)+'</p><button type="button" class="btn btn-ghost btn-small" id="beginnerReveal">نمایش پاسخ و دلیل</button><p id="beginnerAnswer" hidden>'+esc(st.answer)+'</p></div>';$('#beginnerPrev').disabled=beginnerIndex===0;$('#beginnerNext').textContent=beginnerIndex===d.steps.length-1?'پایان آموزش پایه':'گام بعدی';$('#beginnerReveal').addEventListener('click',()=>{$('#beginnerAnswer').hidden=false;$('#beginnerReveal').disabled=true;$('#beginnerReveal').textContent='پاسخ را دیدی';});const notes=safeRead('algoBeginnerNotes',{});$('#beginnerPersonalNote').value=notes[currentKey]||'';$('#saveBeginnerNote').addEventListener('click',()=>{const all=safeRead('algoBeginnerNotes',{});all[currentKey]=$('#beginnerPersonalNote').value;localStorage.setItem('algoBeginnerNotes',JSON.stringify(all));$('#beginnerNoteStatus').textContent='یادداشت این فصل روی همین دستگاه ذخیره شد.';});}
function renderLesson(key){
 const d=lessons[key]; if(!d)return;
 currentKey=key; qi=0;score=0;answered=false;started=false;finished=false;beginnerIndex=0;
 $('#lessonTitle').textContent=d.title;
 const sections=d.sections.map((s,i)=>'<section class="deep-section"><h3>'+esc(s[0])+'</h3><p>'+esc(s[1])+'</p></section>').join('');
 const q=(bank[key]||[]);
 $('#lessonBody').innerHTML=beginnerMarkup(key)+'<div class="deep-lesson">'+sections+
 '<div class="deep-example"><b>مثال حل‌شده</b><p>'+esc(d.example||'')+'</p></div>'+
 '<div class="deep-trap"><b>دام امتحانی</b><p>'+esc(d.trap||'')+'</p></div>'+
 '<div class="deep-complexity"><b>خلاصهٔ پیچیدگی</b><p>'+esc(d.complexity||'')+'</p></div>'+
 '<div class="chapter-quiz"><div class="quiz-head"><div><small>آزمون فصل</small><h3>سنجش فهم مطلب</h3></div><span id="deepQuizCount">۰۱ / '+fa(q.length)+'</span></div>'+
 '<div id="deepQuizQuestion"></div><div id="deepQuizFeedback" aria-live="polite"></div>'+
 '<button class="btn btn-primary btn-small" id="deepQuizNext" type="button">شروع آزمون</button></div>'+
 '<div class="written-prompts"><div class="written-heading"><div><h3>تمرین‌های تشریحی با پاسخ کامل</h3><p id="writtenCount">تمرین‌ها را حل کن و سپس پاسخ مرحله‌به‌مرحله را باز کن.</p></div><button type="button" class="btn btn-ghost btn-small" id="writtenToggle">نمایش همهٔ پاسخ‌ها</button></div><div id="writtenExerciseList"></div></div></div>';
 $('#lessonComplete').dataset.key=key;
 $('#lessonComplete').textContent='علامت‌گذاری به‌عنوان مطالعه‌شده ✓';
 $('#lessonModal').classList.remove('hidden');
 $('#deepQuizNext').addEventListener('click',quizNext);
 paintWritten(key);
 if(beginner[key]&&beginner[key].steps){let lessonScale=1;$('#lessonFontUp').addEventListener('click',()=>{lessonScale=Math.min(1.35,lessonScale+.1);$('#beginnerStage').style.fontSize=(13*lessonScale)+'px';});$('#lessonFontDown').addEventListener('click',()=>{lessonScale=Math.max(.9,lessonScale-.1);$('#beginnerStage').style.fontSize=(13*lessonScale)+'px';});paintBeginner();$('#beginnerPrev').addEventListener('click',()=>{if(beginnerIndex>0){beginnerIndex--;paintBeginner();}});$('#beginnerNext').addEventListener('click',()=>{if(beginnerIndex<beginner[key].steps.length-1){beginnerIndex++;paintBeginner();}else{$('#beginnerStage').innerHTML='<div class="beginner-finish">آفرین؛ آموزش پایهٔ این فصل را تمام کردی. حالا متن تکمیلی و مثال دانشگاهی را بخوان.</div>';$('#beginnerNext').disabled=true;}});}
 showQuizIntro();
}
function paintWritten(key){
 const exercises=(window.ACADEMY_WRITTEN||{})[key]||[];
 const host=$('#writtenExerciseList');
 if(!host)return;
 $('#writtenCount').textContent=fa(exercises.length)+' تمرین همراه با پاسخ مرحله‌به‌مرحله';
 host.innerHTML=exercises.map((item,i)=>'<details class="written-solution"><summary><span>تمرین '+fa(i+1)+'</span> '+esc(item[0])+'</summary><div class="written-answer"><b>راه‌حل تشریحی</b><p>'+esc(item[1])+'</p></div></details>').join('');
 const toggle=$('#writtenToggle');
 if(toggle){toggle.textContent='نمایش همهٔ پاسخ‌ها';toggle.onclick=()=>{const open=exercises.length&&host.querySelectorAll('details[open]').length!==exercises.length;host.querySelectorAll('details').forEach(d=>d.open=!!open);toggle.textContent=open?'بستن همهٔ پاسخ‌ها':'نمایش همهٔ پاسخ‌ها';};}
}
function showQuizIntro(){started=false;finished=false;const q=bank[currentKey]||[];$('#deepQuizCount').textContent=q.length?'۰۱ / '+fa(q.length):'تمرین ندارد';$('#deepQuizQuestion').innerHTML='<p>این آزمون '+fa(q.length)+' سؤال چهارگزینه‌ای دارد. پس از هر پاسخ، دلیل گزینهٔ درست نمایش داده می‌شود.</p>';$('#deepQuizFeedback').textContent='';$('#deepQuizNext').textContent='شروع آزمون';}
function quizNext(){
 const q=bank[currentKey]||[]; if(!q.length)return;
 if(finished){qi=0;score=0;answered=false;started=true;finished=false}
 else if(!started){started=true}
 else {qi++}
 if(qi>=q.length){finished=true;$('#deepQuizQuestion').innerHTML='<h4>پایان آزمون</h4><p>امتیاز: '+fa(score)+' از '+fa(q.length)+'</p>';$('#deepQuizFeedback').textContent='نتیجه روی همین دستگاه ذخیره شد.';let all=safeRead('algoQuizScores',{});all[currentKey]={score:score,total:q.length};localStorage.setItem('algoQuizScores',JSON.stringify(all));const reviewDates=safeRead('algoReviewDates',{});reviewDates[currentKey]=Date.now()+(score/q.length>=0.8?3:1)*86400000;localStorage.setItem('algoReviewDates',JSON.stringify(reviewDates));localStorage.setItem('algoXP',String(Number(localStorage.getItem('algoXP')||0)+score*5));$('#deepQuizNext').textContent='آزمون دوباره';window.dispatchEvent(new Event('algo:data'));window.dispatchEvent(new CustomEvent('algo:activity',{detail:{type:'quiz'}}));return}
 answered=false;const item=q[qi];$('#deepQuizCount').textContent=fa(qi+1)+' / '+fa(q.length);
 $('#deepQuizQuestion').innerHTML='<h4>'+esc(item[0])+'</h4><div class="deep-options">'+item[1].map((x,i)=>'<button type="button" data-choice="'+i+'">'+esc(x)+'</button>').join('')+'</div>';
 $('#deepQuizFeedback').textContent='';$('#deepQuizNext').textContent=qi===q.length-1?'نمایش نتیجه':'سؤال بعدی';
 qAll('#deepQuizQuestion [data-choice]').forEach(b=>b.addEventListener('click',()=>{
  if(answered)return;answered=true;const chosen=+b.dataset.choice,correct=item[2];
  if(chosen===correct)score++;
  qAll('#deepQuizQuestion [data-choice]').forEach((x,i)=>{x.disabled=true;if(i===correct)x.classList.add('is-correct');if(i===chosen&&chosen!==correct)x.classList.add('is-wrong')});
  $('#deepQuizFeedback').textContent=(chosen===correct?'درست است. ':'پاسخ درست: '+item[1][correct]+'. ')+item[3];
  $('#deepQuizNext').textContent=qi===q.length-1?'نمایش نتیجه':'سؤال بعدی';
 }));
}
document.addEventListener('click',e=>{
 const b=e.target.closest('.open-lesson');if(!b)return;
 if(!lessons[b.dataset.lesson])return;
 e.preventDefault();e.stopImmediatePropagation();renderLesson(b.dataset.lesson);
},true);
const extra=document.createElement('section');extra.className='section-wrap section-block extra-labs';extra.id='extraLabs';
extra.innerHTML='<div class="section-heading"><div><div class="eyebrow">کارگاه حل مسئله</div><h2>آزمایشگاه‌های <span class="gradient-text">تکمیلی</span></h2><p>ساختارها و الگوریتم‌ها را اجرا کن و نتیجه را مرحله‌به‌مرحله ببین.</p></div></div>'+
'<div class="extra-tabs"><button class="active" data-tool="graph">گراف و پیمایش</button><button data-tool="heap">Heap</button><button data-tool="matrix">زنجیره ماتریس</button><button data-tool="mst">Prim و Kruskal</button><button data-tool="paths">شمارش مسیرها</button><button data-tool="list">لیست پیوندی</button><button data-tool="sort">مرتب‌سازی</button></div>'+
'<div class="extra-panel" id="tool-graph"><div class="tool-row"><label>روش پیمایش<select id="graphMethod"><option value="bfs">BFS</option><option value="dfs">DFS</option></select></label><label>رأس شروع<select id="graphStart"><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option></select></label><button class="btn btn-primary btn-small" id="runGraph">اجرای پیمایش</button></div><p class="tool-hint">گراف نمونه: A-B، A-C، B-D، B-E، C-F، E-F</p><div id="graphMatrix"></div><div id="graphResult" class="tool-result">برای دیدن ترتیب بازدید، اجرا را بزن.</div></div>'+
'<div class="extra-panel hidden" id="tool-heap"><div class="tool-row"><label>عدد<input id="heapValue" type="number" placeholder="مثلاً ۴۲"></label><button class="btn btn-primary btn-small" id="heapAdd">درج در Max-Heap</button><button class="btn btn-ghost btn-small" id="heapPop">حذف بیشینه</button><button class="btn btn-ghost btn-small" id="heapClear">پاک‌کردن</button></div><div id="heapView" class="tool-result">Heap خالی است.</div><p class="tool-hint">پس از درج، عنصر تا برقرارشدن شرط والد ≥ فرزندان بالا می‌رود.</p></div>'+
'<div class="extra-panel hidden" id="tool-matrix"><div class="tool-row"><label>ابعاد ماتریس‌ها (با کاما)<input id="matrixDims" value="10,30,5,60" dir="ltr"></label><button class="btn btn-primary btn-small" id="matrixSolve">محاسبهٔ کمترین هزینه</button></div><div id="matrixResult" class="tool-result">مثال آماده: ۱۰،۳۰،۵،۶۰</div></div>'+
'<div class="extra-panel hidden" id="tool-mst"><div class="tool-row"><label>الگوریتم<select id="mstMethod"><option value="kruskal">Kruskal</option><option value="prim">Prim</option></select></label><button class="btn btn-primary btn-small" id="mstRun">اجرای الگوریتم</button></div><p class="tool-hint">گراف وزن‌دار نمونه: AB=۱، BC=۲، AC=۳، CD=۴، BD=۵، DE=۲، CE=۶</p><div id="mstResult" class="tool-result">برای ساخت درخت پوشای کمینه اجرا را بزن.</div></div>'+
'<div class="extra-panel hidden" id="tool-paths"><div class="tool-row"><label>طول راه‌پیمایی<select id="pathLength"><option value="0">۰</option><option value="1">۱</option><option value="2" selected>۲</option><option value="3">۳</option><option value="4">۴</option><option value="5">۵</option></select></label><label>از رأس<select id="pathFrom"><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option></select></label><label>به رأس<select id="pathTo"><option>A</option><option>B</option><option>C</option><option>D</option><option>E</option><option>F</option></select></label><button class="btn btn-primary btn-small" id="pathRun">شمارش راه‌پیمایی‌ها</button></div><div id="pathResult" class="tool-result">A به توان k را محاسبه کن؛ توان ماتریس تعداد راه‌پیمایی‌های دقیقاً k یالی را می‌شمارد.</div></div>'+
'<div class="extra-panel hidden" id="tool-list"><div class="tool-row"><label>مقدار گره<input id="listValue" type="number" placeholder="عدد"></label><button class="btn btn-primary btn-small" id="listAdd">افزودن انتها</button><button class="btn btn-ghost btn-small" id="listDelete">حذف مقدار</button><button class="btn btn-ghost btn-small" id="listFind">جست‌وجو</button><button class="btn btn-ghost btn-small" id="listClear">پاک‌کردن</button></div><div id="listView" class="tool-result">لیست خالی است.</div></div>'+
'<div class="extra-panel hidden" id="tool-sort"><div class="tool-row"><label>اعداد (با کاما)<input id="sortValues" value="8,3,7,4,9,2,6" dir="ltr"></label><label>روش<select id="sortMethod"><option value="bubble">حبابی</option><option value="insertion">درجی</option><option value="merge">ادغامی</option><option value="quick">سریع</option><option value="heap">هرمی</option></select></label><button class="btn btn-primary btn-small" id="sortRun">مرتب‌سازی</button></div><div id="sortResult" class="tool-result">اعداد را وارد و اجرا کن.</div></div>';
const practice=$('#practice');if(practice)practice.parentNode.insertBefore(extra,practice);
qAll('.extra-tabs button').forEach(b=>b.addEventListener('click',()=>{qAll('.extra-tabs button').forEach(x=>x.classList.toggle('active',x===b));qAll('.extra-panel').forEach(p=>p.classList.toggle('hidden',p.id!=='tool-'+b.dataset.tool))}));
const adj={A:['B','C'],B:['A','D','E'],C:['A','F'],D:['B'],E:['B','F'],F:['C','E']};
const names=Object.keys(adj);
$('#graphMatrix').innerHTML='<div class="matrix-scroll"><table class="adj-table"><tr><th></th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+names.map(n=>'<tr><th>'+n+'</th>'+names.map(m=>'<td>'+(+adj[n].includes(m))+'</td>').join('')+'</tr>').join('')+'</table></div>';
$('#runGraph').addEventListener('click',()=>{const start=$('#graphStart').value,method=$('#graphMethod').value,seen=new Set(),order=[],trace=[];if(method==='bfs'){const queue=[start];seen.add(start);trace.push('صف شروع: ['+start+']؛ رأس شروع را علامت می‌زنیم تا دوباره وارد صف نشود.');while(queue.length){const v=queue.shift();order.push(v);trace.push('رأس '+v+' از ابتدای صف خارج و بازدید شد.');for(const n of adj[v])if(!seen.has(n)){seen.add(n);queue.push(n);trace.push('همسایهٔ '+n+' هنوز دیده نشده بود؛ آن را علامت زدیم و به انتهای صف افزودیم.');}trace.push('صف فعلی: ['+queue.join('، ')+']');}}else{function visit(v){seen.add(v);order.push(v);trace.push('وارد رأس '+v+' شدیم و آن را بازدید کردیم.');for(const n of adj[v])if(!seen.has(n)){trace.push('از '+v+' به همسایهٔ ندیدهٔ '+n+' می‌رویم؛ DFS تا حد امکان عمیق می‌شود.');visit(n)}trace.push('در '+v+' همسایهٔ ندیده نمانده؛ به رأس قبلی برمی‌گردیم.')}visit(start)}$('#graphResult').innerHTML='<b>ترتیب بازدید:</b> '+order.join(' ← ')+'<br><b>تعداد رأس‌های دیده‌شده:</b> '+fa(order.length)+' از ۶<details class="tool-trace"><summary>چرا ترتیب به این شکل شد؟ مشاهدهٔ گام‌ها</summary><ol>'+trace.map(x=>'<li>'+x+'</li>').join('')+'</ol></details>';});
let heap=[];
function heapDraw(){ $('#heapView').innerHTML=heap.length?'<b>آرایه:</b> '+heap.map(fa).join('، ')+'<div class="heap-levels">'+heap.map((v,i)=>'<span><b>'+fa(v)+'</b><small>اندیس '+fa(i)+'</small></span>').join('')+'</div><p>بیشینه در ریشه: '+fa(heap[0])+'</p>':'Heap خالی است.'}
$('#heapAdd').addEventListener('click',()=>{const v=Number($('#heapValue').value);if(!$('#heapValue').value||!Number.isFinite(v))return;const trace=['عدد '+fa(v)+' در آخر آرایه قرار گرفت.'];heap.push(v);let i=heap.length-1;while(i>0){const p=Math.floor((i-1)/2);if(heap[p]>=heap[i]){trace.push('والد '+fa(heap[p])+' از فرزند '+fa(heap[i])+' بزرگ‌تر یا مساوی است؛ شرط Max-Heap برقرار شد و توقف می‌کنیم.');break}trace.push('والد '+fa(heap[p])+' از فرزند '+fa(heap[i])+' کوچک‌تر است؛ جای آن‌ها را عوض می‌کنیم تا مقدار بزرگ‌تر بالاتر برود.');[heap[p],heap[i]]=[heap[i],heap[p]];i=p}if(i===0)trace.push('عدد تازه به ریشه رسید؛ دیگر والدی برای مقایسه ندارد.');heapDraw();$('#heapView').insertAdjacentHTML('beforeend','<details class="tool-trace"><summary>مراحل بالا رفتن عدد در Heap</summary><ol>'+trace.map(x=>'<li>'+x+'</li>').join('')+'</ol></details>');$('#heapValue').value=''});
$('#heapPop').addEventListener('click',()=>{if(!heap.length)return;const trace=[],max=heap[0],last=heap.pop();trace.push('بیشینهٔ ریشه یعنی '+fa(max)+' حذف شد.');if(heap.length){heap[0]=last;trace.push('آخرین عنصر یعنی '+fa(last)+' را موقتاً به ریشه آوردیم.');let i=0;while(true){let l=2*i+1,r=l+1,b=i;if(l<heap.length&&heap[l]>heap[b])b=l;if(r<heap.length&&heap[r]>heap[b])b=r;if(b===i){trace.push('هیچ فرزند بزرگ‌تری وجود ندارد؛ شرط والد ≥ فرزندان برقرار است.');break}trace.push('فرزند بزرگ‌تر '+fa(heap[b])+' از والد '+fa(heap[i])+' بزرگ‌تر است؛ جابه‌جا می‌کنیم تا بیشینه بالاتر برود.');[heap[i],heap[b]]=[heap[b],heap[i]];i=b}}heapDraw();$('#heapView').insertAdjacentHTML('beforeend','<p>بیشینهٔ حذف‌شده: '+fa(max)+'</p><details class="tool-trace"><summary>مراحل پایین‌آمدن عنصر در Heap</summary><ol>'+trace.map(x=>'<li>'+x+'</li>').join('')+'</ol></details>')});
$('#heapClear').addEventListener('click',()=>{heap=[];heapDraw()});
$('#matrixSolve').addEventListener('click',()=>{const p=$('#matrixDims').value.split(',').map(x=>Number(x.trim()));if(p.length<2||p.some(x=>!Number.isInteger(x)||x<=0)){$('#matrixResult').textContent='ابعاد باید اعداد صحیح مثبت و با کاما جدا شده باشند.';return}const n=p.length-1,m=Array.from({length:n},()=>Array(n).fill(0)),s=Array.from({length:n},()=>Array(n).fill(0));for(let len=2;len<=n;len++)for(let i=0;i<=n-len;i++){const j=i+len-1;m[i][j]=Infinity;for(let k=i;k<j;k++){const v=m[i][k]+m[k+1][j]+p[i]*p[k+1]*p[j+1];if(v<m[i][j]){m[i][j]=v;s[i][j]=k}}}function par(i,j){if(i===j)return 'A'+(i+1);const k=s[i][j];return '('+par(i,k)+' × '+par(k+1,j)+')'}const costTable='<div class="matrix-scroll"><table class="adj-table"><tr><th>i \\ j</th>'+m.map((row,j)=>'<th>'+fa(j+1)+'</th>').join('')+'</tr>'+m.map((row,i)=>'<tr><th>'+fa(i+1)+'</th>'+row.map((v,j)=>'<td>'+(j<i?'—':fa(v))+'</td>').join('')+'</tr>').join('')+'</table></div>';$('#matrixResult').innerHTML='<b>کمترین تعداد ضرب اسکالر:</b> '+fa(m[0][n-1])+'<br><b>پرانتزگذاری بهینه:</b> '+par(0,n-1)+'<br><b>ابعاد:</b> '+p.map(fa).join(' × ')+'<details class="tool-trace"><summary>چطور کمترین هزینه را پیدا کردیم؟</summary><p>برای هر بازه، همهٔ محل‌های جداکردن زنجیره را امتحان کردیم. هزینهٔ هر انتخاب برابر هزینهٔ بخش چپ + هزینهٔ بخش راست + هزینهٔ ضرب دو حاصل است؛ کمترین مقدار در جدول ذخیره می‌شود.</p>'+costTable+'</details>'});
function matMul(a,b){const n=a.length,c=Array.from({length:n},()=>Array(n).fill(0));for(let i=0;i<n;i++)for(let k=0;k<n;k++)for(let j=0;j<n;j++)c[i][j]+=a[i][k]*b[k][j];return c}
function matPow(a,k){const n=a.length;let result=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j))),base=a.map(r=>[...r]);while(k>0){if(k%2)result=matMul(result,base);k=Math.floor(k/2);if(k)base=matMul(base,base)}return result}
$('#pathRun').addEventListener('click',()=>{const k=Number($('#pathLength').value),from=names.indexOf($('#pathFrom').value),to=names.indexOf($('#pathTo').value),A=names.map(v=>names.map(w=>+adj[v].includes(w))),P=matPow(A,k);const table='<div class="matrix-scroll"><table class="adj-table"><tr><th></th>'+names.map(n=>'<th>'+n+'</th>').join('')+'</tr>'+P.map((row,i)=>'<tr><th>'+names[i]+'</th>'+row.map(v=>'<td>'+fa(v)+'</td>').join('')+'</tr>').join('')+'</table></div>';$('#pathResult').innerHTML='<b>تعداد راه‌پیمایی‌های دقیقاً '+fa(k)+' یالی از '+names[from]+' به '+names[to]+': '+fa(P[from][to])+'</b>'+table+'<p>این مقدار از درایهٔ متناظر در A<sup>'+fa(k)+'</sup> به دست آمده است. راه‌پیمایی می‌تواند رأس یا یال تکراری داشته باشد؛ بنابراین الزاماً تعداد مسیرهای ساده نیست.</p>'});
const weighted=[['A','B',1],['B','C',2],['A','C',3],['C','D',4],['B','D',5],['D','E',2],['C','E',6]];
$('#mstRun').addEventListener('click',()=>{const method=$('#mstMethod').value,vertices=['A','B','C','D','E'],chosen=[];let total=0;
if(method==='kruskal'){const parent=Object.fromEntries(vertices.map(v=>[v,v]));function root(x){while(parent[x]!==x){parent[x]=parent[parent[x]];x=parent[x]}return x}for(const e of [...weighted].sort((a,b)=>a[2]-b[2])){const x=root(e[0]),y=root(e[1]);if(x!==y){parent[x]=y;chosen.push(e);total+=e[2];if(chosen.length===vertices.length-1)break}}}
else{const used=new Set(['A']);while(used.size<vertices.length){const candidates=weighted.filter(e=>(used.has(e[0])&&!used.has(e[1]))||(!used.has(e[0])&&used.has(e[1]))).sort((a,b)=>a[2]-b[2]);if(!candidates.length)break;const e=candidates[0];chosen.push(e);total+=e[2];used.add(e[0]);used.add(e[1])}}
$('#mstResult').innerHTML='<b>یال‌های انتخاب‌شده:</b> '+chosen.map(e=>e[0]+'—'+e[1]+' ('+fa(e[2])+')').join('، ')+'<br><b>وزن کل:</b> '+fa(total)+'<br><b>تعداد یال:</b> '+fa(chosen.length)+' از '+fa(vertices.length-1);
});
let linked=[];
function listDraw(){ $('#listView').innerHTML=linked.length?linked.map((v,i)=>'<span class="linked-node">'+fa(v)+'</span>'+(i<linked.length-1?'<b class="linked-arrow">←</b>':'<b class="linked-null">null</b>')).join(''):'لیست خالی است.'}
$('#listAdd').addEventListener('click',()=>{if($('#listValue').value==='')return;linked.push(Number($('#listValue').value));listDraw();$('#listValue').value=''});
$('#listDelete').addEventListener('click',()=>{const v=Number($('#listValue').value),i=linked.indexOf(v);$('#listView').dataset.message=i<0?'مقدار پیدا نشد.':'مقدار حذف شد.';if(i>=0)linked.splice(i,1);listDraw();$('#listView').insertAdjacentHTML('beforeend','<p>'+$('#listView').dataset.message+'</p>')});
$('#listFind').addEventListener('click',()=>{const v=Number($('#listValue').value),i=linked.indexOf(v);$('#listView').insertAdjacentHTML('beforeend','<p>'+(i<0?'مقدار پیدا نشد.':'مقدار در موقعیت '+fa(i)+' پیدا شد.')+'</p>')});
$('#listClear').addEventListener('click',()=>{linked=[];listDraw()});
$('#sortRun').addEventListener('click',()=>{const values=$('#sortValues').value.split(',').map(x=>Number(x.trim()));if(values.some(x=>!Number.isFinite(x))||!values.length){$('#sortResult').textContent='ورودی عددی معتبر نیست.';return}const method=$('#sortMethod').value,original=[...values];let a=[...values],comps=0,swaps=0;const steps=[];
if(method==='bubble'){for(let i=0;i<a.length;i++){let changed=false;for(let j=0;j<a.length-i-1;j++){comps++;if(a[j]>a[j+1]){[a[j],a[j+1]]=[a[j+1],a[j]];swaps++;changed=true}}steps.push('پایان گذر '+fa(i+1)+': '+a.map(fa).join('، ')+'. بزرگ‌ترین مقدارِ بخش بررسی‌شده به انتهای آن رسیده است.');if(!changed){steps.push('در این گذر جابه‌جایی نداشتیم؛ پس آرایه مرتب است و زودتر متوقف می‌شویم.');break}}}
else if(method==='insertion'){for(let i=1;i<a.length;i++){let x=a[i],j=i-1;while(j>=0){comps++;if(a[j]<=x)break;a[j+1]=a[j];swaps++;j--}a[j+1]=x;steps.push('عدد '+fa(x)+' را در بخش مرتب قبلی جا دادیم: '+a.map(fa).join('، ')+'.')}} 
else if(method==='merge'){function msort(x){if(x.length<2)return x;const mid=Math.floor(x.length/2),l=msort(x.slice(0,mid)),r=msort(x.slice(mid)),o=[];let i=0,j=0;while(i<l.length&&j<r.length){comps++;o.push(l[i]<=r[j]?l[i++]:r[j++])}const merged=o.concat(l.slice(i),r.slice(j));steps.push('دو بخش '+l.map(fa).join('، ')+' و '+r.map(fa).join('، ')+' را مرتب ادغام کردیم: '+merged.map(fa).join('، ')+'.');return merged}a=msort(a)}
else if(method==='quick'){function q(l,r){if(l>=r)return;const pivot=a[Math.floor((l+r)/2)];let i=l,j=r;while(i<=j){while(i<=r&&a[i]<pivot){comps++;i++}while(j>=l&&a[j]>pivot){comps++;j--}if(i<=j){if(i!==j){[a[i],a[j]]=[a[j],a[i]];swaps++}i++;j--}}steps.push('با محور '+fa(pivot)+' بازه را جدا کردیم: '+a.map(fa).join('، ')+'.');if(l<j)q(l,j);if(i<r)q(i,r)}q(0,a.length-1)}
else {const h=[];for(const x of a){h.push(x);let i=h.length-1;while(i>0){const p=Math.floor((i-1)/2);comps++;if(h[p]>=h[i])break;[h[p],h[i]]=[h[i],h[p]];swaps++;i=p}}steps.push('Max-Heap ساخته شد؛ بیشینه در ریشه است: '+h.map(fa).join('، ')+'.');const out=[];while(h.length){out.push(h[0]);const z=h.pop();if(h.length){h[0]=z;let i=0;while(true){let l=2*i+1,r=l+1,b=i;if(l<h.length){comps++;if(h[l]>h[b])b=l}if(r<h.length){comps++;if(h[r]>h[b])b=r}if(b===i)break;[h[i],h[b]]=[h[b],h[i]];swaps++;i=b}}steps.push('بیشینهٔ '+fa(out[out.length-1])+' را برداشتیم؛ Heap باقی‌مانده: ['+h.map(fa).join('، ')+'].')}a=out.reverse()}
const complexity={bubble:'بدترین Θ(n²)، بهترین Θ(n) با توقف زودهنگام',insertion:'بدترین Θ(n²)، بهترین Θ(n)',merge:'Θ(n log n) در همهٔ حالت‌ها',quick:'میانگین Θ(n log n)، بدترین Θ(n²)',heap:'Θ(n log n) در بدترین حالت'}[method];
$('#sortResult').innerHTML='<b>ورودی:</b> '+original.map(fa).join('، ')+'<br><b>خروجی مرتب:</b> '+a.map(fa).join('، ')+'<br><b>مقایسه‌های ثبت‌شده:</b> '+fa(comps)+' · <b>جابه‌جایی/انتقال:</b> '+fa(swaps)+'<br><b>پیچیدگی نظری:</b> '+complexity+'<details class="tool-trace"><summary>مشاهدهٔ مراحل تغییر آرایه</summary><ol>'+steps.map(x=>'<li>'+x+'</li>').join('')+'</ol></details>';
});

/* آزمون جامع زمان‌دار و متوازن از تمام فصل‌ها */
(()=>{
const chapterNames={math:'ریاضی پایه',recursion:'بازگشت',master:'حل روابط بازگشتی',trees:'درخت، BST و Heap',list:'لیست پیوندی',graphs:'گراف و پیمایش',mst:'درخت پوشای کمینه',matrix:'زنجیرهٔ ماتریس',catalan:'اعداد کاتالان',paths:'شمارش مسیر',sorting:'مرتب‌سازی',exam:'مهارت امتحان'};
let mockQuestions=[],mockAnswers={},mockIndex=0,mockDeadline=0,mockTimer=null,mockFinished=false,mockDuration=0;
const shuffleMock=a=>{const x=[...a];for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];}return x;};
function startMockExam(){
 clearInterval(mockTimer);mockTimer=null;mockFinished=false;mockAnswers={};mockIndex=0;
 const count=Number($('#mockExamCount').value),minutes=Number($('#mockExamMinutes').value);
 const keys=Object.keys(bank).filter(k=>Array.isArray(bank[k])&&bank[k].length);
 const pools=Object.fromEntries(keys.map(k=>[k,shuffleMock(bank[k])]));
 mockQuestions=[];
 while(mockQuestions.length<count){
  for(const key of shuffleMock(keys)){
   if(mockQuestions.length>=count)break;
   if(pools[key].length)mockQuestions.push({key,item:pools[key].pop()});
  }
 }
 mockQuestions=shuffleMock(mockQuestions);
 mockDuration=minutes*60;mockDeadline=Date.now()+mockDuration*1000;
 $('#mockExamPanel').classList.remove('hidden');$('#mockExamLive').classList.remove('hidden');$('#mockExamResult').classList.add('hidden');
 $('#mockExamStart').textContent='شروع دوباره با تنظیمات فعلی';
 renderMockQuestion();updateMockClock();
 mockTimer=setInterval(updateMockClock,1000);
}
function updateMockClock(){
 if(!mockDeadline)return;
 const left=Math.max(0,Math.ceil((mockDeadline-Date.now())/1000));
 $('#mockExamClock').textContent=fa(Math.floor(left/60))+':'+fa(String(left%60).padStart(2,'0'));
 if(left===0)finishMockExam(true);
}
function renderMockQuestion(){
 const entry=mockQuestions[mockIndex];if(!entry)return;
 const item=entry.item,chosen=mockAnswers[mockIndex];
 $('#mockExamProgress').textContent='سؤال '+fa(mockIndex+1)+' از '+fa(mockQuestions.length)+' · '+chapterNames[entry.key];
 $('#mockExamProgressBar').style.width=((mockIndex+1)/mockQuestions.length*100)+'%';
 $('#mockExamQuestion').innerHTML='<h4>'+esc(item[0])+'</h4><div class="mock-exam-options">'+item[1].map((option,i)=>'<button type="button" data-mock-choice="'+i+'" class="'+(chosen===i?'selected':'')+'"><span>'+fa(i+1)+'</span>'+esc(option)+'</button>').join('')+'</div>';
 qAll('#mockExamQuestion [data-mock-choice]').forEach(button=>button.addEventListener('click',()=>{
  if(mockFinished)return;
  mockAnswers[mockIndex]=Number(button.dataset.mockChoice);
  qAll('#mockExamQuestion [data-mock-choice]').forEach((b,i)=>b.classList.toggle('selected',i===mockAnswers[mockIndex]));
 }));
 $('#mockExamPrev').disabled=mockIndex===0;
 $('#mockExamNext').textContent=mockIndex===mockQuestions.length-1?'ثبت آزمون و دیدن نتیجه':'سؤال بعدی';
}
function finishMockExam(timeExpired=false){
 if(mockFinished||!mockQuestions.length)return;
 mockFinished=true;clearInterval(mockTimer);mockTimer=null;
 const correct=mockQuestions.reduce((n,x,i)=>n+(mockAnswers[i]===x.item[2]?1:0),0);
 const total=mockQuestions.length,score=Math.round(correct*300/total),answered=Object.keys(mockAnswers).length;
 const elapsed=Math.min(mockDuration,Math.floor((Date.now()-(mockDeadline-mockDuration*1000))/1000));
 const savedHistory=safeRead('algoMockExamHistory',[]),history=Array.isArray(savedHistory)?savedHistory:[];
 history.unshift({date:new Date().toISOString(),total,correct,answered,score,elapsed});
 try{localStorage.setItem('algoMockExamHistory',JSON.stringify(history.slice(0,10)));}catch(_){}window.dispatchEvent(new Event('algo:data'));window.dispatchEvent(new CustomEvent('algo:activity',{detail:{type:'exam'}}));
 let review='<div class="mock-exam-review"><h4>بررسی پاسخ‌ها</h4>';
 mockQuestions.forEach((entry,i)=>{
  const item=entry.item,selected=mockAnswers[i],right=item[2];
  review+='<details><summary>سؤال '+fa(i+1)+' · '+(selected===right?'درست':selected===undefined?'بی‌پاسخ':'نادرست')+' · '+esc(item[0])+'</summary><p><b>پاسخ تو:</b> '+(selected===undefined?'بی‌پاسخ':esc(item[1][selected]))+'</p><p><b>پاسخ درست:</b> '+esc(item[1][right])+'</p><p>'+esc(item[3])+'</p></details>';
 });
 review+='</div>';
 $('#mockExamLive').classList.add('hidden');
 $('#mockExamResult').classList.remove('hidden');
 $('#mockExamResult').innerHTML='<div class="mock-exam-result-head"><span>نتیجهٔ آزمون جامع</span><b>'+fa(score)+' از ۳۰۰</b></div><div class="mock-exam-result-stats"><div><b>'+fa(correct)+' از '+fa(total)+'</b><small>پاسخ درست</small></div><div><b>'+fa(answered)+'</b><small>پاسخ داده‌شده</small></div><div><b>'+fa(total-answered)+'</b><small>بی‌پاسخ</small></div></div><p>'+(timeExpired?'زمان آزمون تمام شد. ':'آزمون با موفقیت ثبت شد. ')+'برای هر سؤال، پاسخ درست و توضیح آن را در پایین ببین.</p>'+review+'<button type="button" class="btn btn-primary" id="mockExamAgain">شروع آزمون تازه</button>';
 $('#mockExamAgain').addEventListener('click',startMockExam);
}
$('#mockExamStart').addEventListener('click',startMockExam);
$('#mockExamPrev').addEventListener('click',()=>{if(mockIndex>0){mockIndex--;renderMockQuestion();}});
$('#mockExamNext').addEventListener('click',()=>{if(mockIndex===mockQuestions.length-1)finishMockExam(false);else{mockIndex++;renderMockQuestion();}});
})();

})();