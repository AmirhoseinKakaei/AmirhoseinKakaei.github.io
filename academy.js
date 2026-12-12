(()=>{
const $=s=>document.querySelector(s), qAll=s=>[...document.querySelectorAll(s)], esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
const safeRead=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??f}catch(_){return f}};
const bank=window.ACADEMY_QUIZZES||{}, lessons=window.ACADEMY_CURRICULUM||{};Object.keys(window.ACADEMY_QUIZZES_EXTRA||{}).forEach(k=>{bank[k]=[...(bank[k]||[]),...window.ACADEMY_QUIZZES_EXTRA[k]]});
let currentKey=null,qi=0,score=0,answered=false,started=false,finished=false,beginnerIndex=0;
const beginner=window.ACADEMY_BEGINNER||{};
function beginnerMarkup(key){const d=beginner[key];if(!d||!d.steps)return '';return '<section class="beginner-tutor"><div class="beginner-top"><span>مسیر یادگیری از صفر مطلق</span><span id="beginnerProgress"></span></div><h3>'+esc(d.title)+'</h3><p class="beginner-intro">'+esc(d.intro)+'</p><div class="beginner-progress"><i id="beginnerProgressBar"></i></div><div id="beginnerStage"></div><div class="beginner-controls"><button type="button" class="btn btn-ghost btn-small" id="beginnerPrev">گام قبلی</button><button type="button" class="btn btn-primary btn-small" id="beginnerNext">گام بعدی</button></div><p class="beginner-note">هر مرحله توضیح می‌دهد چه شد و چرا شد. تا نفهمیدی جلو نرو.</p></section>';}
function paintBeginner(){const d=beginner[currentKey];if(!d||!d.steps)return;const st=d.steps[beginnerIndex];$('#beginnerProgress').textContent='گام '+fa(beginnerIndex+1)+' از '+fa(d.steps.length);$('#beginnerProgressBar').style.width=((beginnerIndex+1)/d.steps.length*100)+'%';$('#beginnerStage').innerHTML='<div class="beginner-step-title">'+esc(st.title)+'</div><div class="beginner-card"><b>اول تصورش کن</b><p>'+esc(st.story)+'</p></div><div class="beginner-card beginner-action"><b>حالا چه اتفاقی می‌افتد؟</b><p>'+esc(st.action)+'</p></div><div class="beginner-card beginner-why"><b>چرا این اتفاق افتاد؟</b><p>'+esc(st.why)+'</p></div><div class="beginner-card beginner-result"><b>پس نتیجه چیست؟</b><p>'+esc(st.result)+'</p></div><div class="beginner-check"><b>خودت امتحان کن</b><p>'+esc(st.check)+'</p><button type="button" class="btn btn-ghost btn-small" id="beginnerReveal">نمایش پاسخ و دلیل</button><p id="beginnerAnswer" hidden>'+esc(st.answer)+'</p></div>';$('#beginnerPrev').disabled=beginnerIndex===0;$('#beginnerNext').textContent=beginnerIndex===d.steps.length-1?'پایان آموزش پایه':'گام بعدی';$('#beginnerReveal').addEventListener('click',()=>{$('#beginnerAnswer').hidden=false;$('#beginnerReveal').disabled=true;$('#beginnerReveal').textContent='پاسخ را دیدی';});}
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
 '<div class="written-prompts"><h3>تمرین‌های تشریحی پیشنهادی</h3><ol>'+written[key].map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p>برای هر پاسخ، مراحل حل، دلیل انتخاب روش و تحلیل زمان و حافظه را بنویس.</p></div></div>';
 $('#lessonComplete').dataset.key=key;
 $('#lessonComplete').textContent='علامت‌گذاری به‌عنوان مطالعه‌شده ✓';
 $('#lessonModal').classList.remove('hidden');
 $('#deepQuizNext').addEventListener('click',quizNext);
 if(beginner[key]&&beginner[key].steps){paintBeginner();$('#beginnerPrev').addEventListener('click',()=>{if(beginnerIndex>0){beginnerIndex--;paintBeginner();}});$('#beginnerNext').addEventListener('click',()=>{if(beginnerIndex<beginner[key].steps.length-1){beginnerIndex++;paintBeginner();}else{$('#beginnerStage').innerHTML='<div class="beginner-finish">آفرین؛ آموزش پایهٔ این فصل را تمام کردی. حالا متن تکمیلی و مثال دانشگاهی را بخوان.</div>';$('#beginnerNext').disabled=true;}});}
 showQuizIntro();
}
const written={
math:['با استفاده از تعریف لگاریتم، مقدار log₂۶۴ را مرحله‌به‌مرحله بیاب.','رشد n log n و n² را برای nهای بزرگ مقایسه کن.','با استقرا فرمول مجموع ۱ تا n را اثبات کن.'],
recursion:['رابطهٔ برج هانوی را بنویس و با بازکردن رابطه فرمول بسته را به دست آور.','برای factorial شبه‌کد بازگشتی بنویس و عمق پشته را تحلیل کن.','برای مسئله‌ای با دو فراخوانی n−۱، رابطه و درخت بازگشت رسم کن.'],
master:['T(n)=۲T(n/۲)+n را با درخت بازگشت حل کن.','رابطهٔ T(n)=۳T(n/۲)+n را با قضیه Master تحلیل کن.','معادله مشخصهٔ T(n)=۴T(n−۱)−۳T(n−۲) را بساز و ریشه‌ها را بیاب.'],
trees:['با درج ۵۰،۳۰،۷۰،۲۰،۴۰،۶۰،۸۰ در BST درخت را رسم و سه پیمایش را بنویس.','یک Max-Heap با درج ۴۵،۲۰،۶۰،۱۰،۳۰،۵۵ بساز و آرایهٔ نهایی را بده.','اگر درخت دودویی ۸ برگ داشته باشد، حداقل چند گرهٔ دوفرزندی می‌تواند داشته باشد؟ فرض‌ها را توضیح بده.'],
list:['در لیست ۱۲→۱۸→۲۵ درج ۲۰ و سپس حذف ۱۸ را با پیوندها نشان بده.','لیست یک‌طرفه و دوطرفه را از نظر حافظه و حذف مقایسه کن.','الگوریتم جست‌وجوی یک مقدار را بنویس و پیچیدگی‌اش را تحلیل کن.'],
graphs:['ماتریس مجاورت یک گراف ۵ رأسی را از روی یال‌های داده‌شده بساز.','BFS و DFS را از رأس A اجرا کن و صف/پشته را در هر گام بنویس.','پیچیدگی پیمایش با ماتریس و فهرست مجاورت را مقایسه کن.'],
mst:['Prim و Kruskal را روی یک گراف وزن‌دار یکسان اجرا و انتخاب یال‌ها را ثبت کن.','اثبات کن هر درخت پوشا روی V رأس دقیقاً V−۱ یال دارد.','علت رد یک یال چرخه‌ساز در Kruskal را توضیح بده.'],
matrix:['هزینهٔ دو پرانتزگذاری زنجیرهٔ سه ماتریس با ابعاد دلخواه را محاسبه و مقایسه کن.','رابطهٔ DP زنجیره ماتریس را توضیح بده و معنی k را روشن کن.','جدول m و s را برای چهار ماتریس پر کن و پرانتزگذاری بهینه را بازسازی کن.'],
catalan:['C₄ را با فرمول بسته محاسبه کن.','با رابطهٔ بازگشتی مقدار C₃ را به دست آور.','توضیح بده چرا تعداد BSTهای دارای n کلید متمایز با Cₙ برابر است.'],
paths:['ماتریس مجاورت یک گراف سه‌رأسی را بساز و A² را حساب کن.','تفاوت walk، trail و simple path را با مثال توضیح بده.','چرا A³ مسیرهای سادهٔ طول سه را الزاماً نمی‌شمارد؟'],
sorting:['Merge Sort را روی ۸ عدد اجرا و درخت تقسیم و ادغام را رسم کن.','بهترین و بدترین حالت Insertion Sort را با تعداد مقایسه تحلیل کن.','Quick Sort چه زمانی به Θ(n²) می‌رسد؟ یک ورودی نمونه بساز.'],
exam:['یک پاسخ کامل برای سؤال BFS بنویس: ایده، شبه‌کد، اجرا، صحت و پیچیدگی.','یک BST و یک Heap را از یک مجموعه اعداد بساز و تفاوت قواعد را توضیح بده.','برای یک الگوریتم، زمان و حافظه را جداگانه تحلیل کن و فرض‌ها را بنویس.']
};
function showQuizIntro(){started=false;finished=false;const q=bank[currentKey]||[];$('#deepQuizCount').textContent=q.length?'۰۱ / '+fa(q.length):'تمرین ندارد';$('#deepQuizQuestion').innerHTML='<p>این آزمون '+fa(q.length)+' سؤال چهارگزینه‌ای دارد. پس از هر پاسخ، دلیل گزینهٔ درست نمایش داده می‌شود.</p>';$('#deepQuizFeedback').textContent='';$('#deepQuizNext').textContent='شروع آزمون';}
function quizNext(){
 const q=bank[currentKey]||[]; if(!q.length)return;
 if(finished){qi=0;score=0;answered=false;started=true;finished=false}
 else if(!started){started=true}
 else {qi++}
 if(qi>=q.length){finished=true;$('#deepQuizQuestion').innerHTML='<h4>پایان آزمون</h4><p>امتیاز: '+fa(score)+' از '+fa(q.length)+'</p>';$('#deepQuizFeedback').textContent='نتیجه روی همین دستگاه ذخیره شد.';let all=safeRead('algoQuizScores',{});all[currentKey]={score:score,total:q.length};localStorage.setItem('algoQuizScores',JSON.stringify(all));$('#deepQuizNext').textContent='آزمون دوباره';return}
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
$('#runGraph').addEventListener('click',()=>{const start=$('#graphStart').value,method=$('#graphMethod').value,seen=new Set(),order=[];if(method==='bfs'){const queue=[start];seen.add(start);while(queue.length){const v=queue.shift();order.push(v);for(const n of adj[v])if(!seen.has(n)){seen.add(n);queue.push(n)}}}else{function visit(v){seen.add(v);order.push(v);for(const n of adj[v])if(!seen.has(n))visit(n)}visit(start)}$('#graphResult').innerHTML='<b>ترتیب بازدید:</b> '+order.join(' ← ')+'<br><b>تعداد رأس‌های دیده‌شده:</b> '+fa(order.length)+' از ۶';});
let heap=[];
function heapDraw(){ $('#heapView').innerHTML=heap.length?'<b>آرایه:</b> '+heap.map(fa).join('، ')+'<div class="heap-levels">'+heap.map((v,i)=>'<span><b>'+fa(v)+'</b><small>اندیس '+fa(i)+'</small></span>').join('')+'</div><p>بیشینه در ریشه: '+fa(heap[0])+'</p>':'Heap خالی است.'}
$('#heapAdd').addEventListener('click',()=>{const v=Number($('#heapValue').value);if(!$('#heapValue').value||!Number.isFinite(v))return;heap.push(v);let i=heap.length-1;while(i>0){const p=Math.floor((i-1)/2);if(heap[p]>=heap[i])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}heapDraw();$('#heapValue').value=''});
$('#heapPop').addEventListener('click',()=>{if(!heap.length)return;const max=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;while(true){let l=2*i+1,r=l+1,b=i;if(l<heap.length&&heap[l]>heap[b])b=l;if(r<heap.length&&heap[r]>heap[b])b=r;if(b===i)break;[heap[i],heap[b]]=[heap[b],heap[i]];i=b}}heapDraw();$('#heapView').insertAdjacentHTML('beforeend','<p>بیشینهٔ حذف‌شده: '+fa(max)+'</p>')});
$('#heapClear').addEventListener('click',()=>{heap=[];heapDraw()});
$('#matrixSolve').addEventListener('click',()=>{const p=$('#matrixDims').value.split(',').map(x=>Number(x.trim()));if(p.length<2||p.some(x=>!Number.isInteger(x)||x<=0)){$('#matrixResult').textContent='ابعاد باید اعداد صحیح مثبت و با کاما جدا شده باشند.';return}const n=p.length-1,m=Array.from({length:n},()=>Array(n).fill(0)),s=Array.from({length:n},()=>Array(n).fill(0));for(let len=2;len<=n;len++)for(let i=0;i<=n-len;i++){const j=i+len-1;m[i][j]=Infinity;for(let k=i;k<j;k++){const v=m[i][k]+m[k+1][j]+p[i]*p[k+1]*p[j+1];if(v<m[i][j]){m[i][j]=v;s[i][j]=k}}}function par(i,j){if(i===j)return 'A'+(i+1);const k=s[i][j];return '('+par(i,k)+' × '+par(k+1,j)+')'}$('#matrixResult').innerHTML='<b>کمترین تعداد ضرب اسکالر:</b> '+fa(m[0][n-1])+'<br><b>پرانتزگذاری بهینه:</b> '+par(0,n-1)+'<br><b>ابعاد:</b> '+p.map(fa).join(' × ')});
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
$('#sortRun').addEventListener('click',()=>{const a=$('#sortValues').value.split(',').map(x=>Number(x.trim()));if(a.some(x=>!Number.isFinite(x))||!a.length){$('#sortResult').textContent='ورودی عددی معتبر نیست.';return}const method=$('#sortMethod').value,original=[...a];let comps=0,swaps=0;
if(method==='bubble'){for(let i=0;i<a.length;i++){let changed=false;for(let j=0;j<a.length-i-1;j++){comps++;if(a[j]>a[j+1]){[a[j],a[j+1]]=[a[j+1],a[j]];swaps++;changed=true}}if(!changed)break}}
else if(method==='insertion'){for(let i=1;i<a.length;i++){let x=a[i],j=i-1;while(j>=0){comps++;if(a[j]<=x)break;a[j+1]=a[j];swaps++;j--}a[j+1]=x}}
else if(method==='merge'){function msort(x){if(x.length<2)return x;const mid=Math.floor(x.length/2),l=msort(x.slice(0,mid)),r=msort(x.slice(mid)),o=[];let i=0,j=0;while(i<l.length&&j<r.length){comps++;o.push(l[i]<=r[j]?l[i++]:r[j++])}return o.concat(l.slice(i),r.slice(j))}const sorted=msort(a);a.splice(0,a.length,...sorted)}
else if(method==='quick'){function q(l,r){if(l>=r)return;const pivot=a[Math.floor((l+r)/2)];let i=l,j=r;while(i<=j){while(a[i]<pivot){comps++;i++}while(a[j]>pivot){comps++;j--}if(i<=j){if(i!==j){[a[i],a[j]]=[a[j],a[i]];swaps++}i++;j--}}if(l<j)q(l,j);if(i<r)q(i,r)}q(0,a.length-1)}
else {const h=[];for(const x of a){h.push(x);let i=h.length-1;while(i>0){let p=Math.floor((i-1)/2);if(h[p]>=h[i])break;[h[p],h[i]]=[h[i],h[p]];i=p}}a=[];while(h.length){a.push(h[0]);const z=h.pop();if(h.length){h[0]=z;let i=0;while(true){let l=2*i+1,r=l+1,b=i;if(l<h.length&&h[l]>h[b])b=l;if(r<h.length&&h[r]>h[b])b=r;if(b===i)break;[h[i],h[b]]=[h[b],h[i]];i=b}}}}
const complexity={bubble:'بدترین Θ(n²)، بهترین Θ(n) با پرچم',insertion:'بدترین Θ(n²)، بهترین Θ(n)',merge:'Θ(n log n) در همه حالت‌ها',quick:'میانگین Θ(n log n)، بدترین Θ(n²)',heap:'Θ(n log n) در بدترین حالت'}[method];
$('#sortResult').innerHTML='<b>ورودی:</b> '+original.map(fa).join('، ')+'<br><b>خروجی مرتب:</b> '+a.map(fa).join('، ')+'<br><b>مقایسه‌های ثبت‌شده:</b> '+fa(comps)+' · <b>جابه‌جایی/انتقال:</b> '+fa(swaps)+'<br><b>پیچیدگی نظری:</b> '+complexity;
});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
})();