const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
const lessons={
math:{title:'ریاضی موردنیاز الگوریتم',body:`<div class="lesson-content"><p>برای تحلیل الگوریتم لازم نیست ریاضی‌دان باشی؛ اما باید چند ابزار ساده را راحت به‌کار ببری. این فصل آن ابزارها را از پایه مرور می‌کند.</p><div class="concept"><b>ایدهٔ اصلی:</b> تحلیل الگوریتم یعنی بررسی کنیم با بزرگ شدن ورودی، مقدار زمان یا حافظهٔ موردنیاز چگونه رشد می‌کند.</div><h3>۱. توان و لگاریتم</h3><p>توان یعنی ضرب تکراری: <code>2³ = 2×2×2 = 8</code>. لگاریتم برعکس توان است: <code>log₂ 8 = 3</code> چون ۲ به توان ۳ برابر ۸ می‌شود.</p><h3>۲. چرا لگاریتم در الگوریتم مهم است؟</h3><p>هر بار که مسئله را نصف می‌کنیم، تعداد دفعات نصف‌کردن تا رسیدن به ۱ تقریباً <code>log₂ n</code> است. به همین دلیل جست‌وجوی دودویی زمان لگاریتمی دارد.</p><h3>۳. مجموع و دنباله</h3><p>مجموع اعداد ۱ تا n برابر <code>n(n+1)/2</code> است؛ بنابراین رشد آن از مرتبهٔ <code>Θ(n²)</code> است. در مقابل، جمع n جملهٔ ثابت از مرتبهٔ <code>Θ(n)</code> خواهد بود.</p><h3>تمرین پیشنهادی</h3><ol><li>مقدار <code>log₂ 32</code> را حساب کن.</li><li>مجموع ۱ تا ۱۰ را با فرمول محاسبه کن.</li><li>توضیح بده چرا نصف کردن مداوم یک عدد، تعداد گام‌های لگاریتمی ایجاد می‌کند.</li></ol></div>`},
recursion:{title:'بازگشت و روابط بازگشتی',body:`<div class="lesson-content"><p>بازگشت یعنی یک تابع برای حل مسئله، نسخهٔ کوچک‌تری از همان مسئله را حل کند. مثل این‌که برای پایین آمدن از پله‌ها، هر بار فقط یک پله پایین بروی و همان کار را برای باقی مسیر تکرار کنی.</p><div class="concept"><b>دو جزء ضروری هر تابع بازگشتی:</b> حالت پایه که جلوی ادامهٔ فراخوانی را می‌گیرد؛ و حالت بازگشتی که مسئله را به نمونه‌ای کوچک‌تر تبدیل می‌کند.</div><h3>مثال: فاکتوریل</h3><p><code>n! = n × (n−1)!</code> و <code>0! = 1</code>. برای محاسبهٔ ۴! داریم: ۴×۳!، سپس ۳×۲!، سپس ۲×۱! و در نهایت ۱×۰!. نتیجه ۲۴ است.</p><h3>برج هانوی</h3><p>برای انتقال n دیسک از میلهٔ مبدأ به مقصد، ابتدا n−1 دیسک را به میلهٔ کمکی می‌بریم، دیسک بزرگ را جابه‌جا می‌کنیم و سپس n−1 دیسک را روی آن می‌گذاریم. بنابراین:</p><div class="concept"><code>T(n) = 2T(n−1) + 1</code><br>با شرط پایهٔ <code>T(1)=1</code>، پاسخ <code>T(n)=2ⁿ−1</code> است.</div><h3>چطور رابطه را می‌سازیم؟</h3><ol><li>تعداد زیرمسئله‌های هم‌اندازه را بشمار.</li><li>اندازهٔ هر زیرمسئله را مشخص کن.</li><li>هزینهٔ کارهایی را که بیرون از فراخوانی‌ها انجام می‌شوند اضافه کن.</li></ol><p>شبیه‌ساز پایین صفحه اجازه می‌دهد حرکت‌های برج هانوی را قدم‌به‌قدم ببینی.</p></div>`},
master:{title:'روش‌های حل روابط بازگشتی',body:`<div class="lesson-content"><p>رابطهٔ بازگشتی هزینهٔ یک الگوریتم را به هزینهٔ ورودی‌های کوچک‌تر وصل می‌کند. چهار روش مهم برای حل آن وجود دارد.</p><h3>۱. جای‌گذاری</h3><p>رابطه را چند بار باز می‌کنیم تا الگو آشکار شود. مثلاً <code>T(n)=T(n/2)+1</code> پس از k مرحله به <code>T(n/2ᵏ)+k</code> می‌رسد. وقتی اندازه به ۱ برسد، <code>n/2ᵏ=1</code> و در نتیجه <code>k=log₂n</code>؛ پس T(n)=Θ(log n).</p><h3>۲. درخت بازگشت</h3><p>هر فراخوانی را یک گره در نظر می‌گیریم. هزینهٔ هر سطح را جمع می‌کنیم و سپس تعداد سطح‌ها را به دست می‌آوریم.</p><h3>۳. معادلهٔ مشخصه</h3><p>برای روابط خطی همگن مانند <code>T(n)=aT(n−1)+bT(n−2)</code> از جواب فرضی <code>rⁿ</code> استفاده می‌شود و ریشه‌های معادلهٔ مشخصه الگوی جواب را مشخص می‌کنند.</p><h3>۴. قضیهٔ Master</h3><p>برای رابطهٔ <code>T(n)=aT(n/b)+f(n)</code> سه حالت اصلی داریم؛ باید f(n) را با <code>n^(log_b a)</code> مقایسه کنیم. بررسی شرط‌های دقیق قضیه ضروری است و نباید فقط از روی ظاهر رابطه نتیجه گرفت.</p><div class="concept">نکتهٔ کلیدی: قبل از انتخاب روش، شکل رابطه و شرایط کاربرد روش را بررسی کن.</div></div>`},
trees:{title:'درخت، BST و Heap',body:`<div class="lesson-content"><p>درخت ساختاری سلسله‌مراتبی از گره‌هاست. گره بالایی ریشه نام دارد؛ گره بدون فرزند برگ است.</p><h3>درخت جست‌وجوی دودویی (BST)</h3><p>برای هر گره، کلیدهای زیر‌درخت چپ کوچک‌تر و کلیدهای زیر‌درخت راست بزرگ‌تر از کلید آن گره‌اند. این قانون باید در تمام زیر‌درخت‌ها برقرار باشد.</p><h3>پیمایش‌ها</h3><ul><li>Preorder: ریشه، چپ، راست</li><li>Inorder: چپ، ریشه، راست؛ در BST مرتب‌شده خروجی می‌دهد.</li><li>Postorder: چپ، راست، ریشه</li></ul><h3>Heap</h3><p>در Max-Heap مقدار هر والد از فرزندانش کوچک‌تر نیست؛ پس بیشینه در ریشه قرار دارد. در Min-Heap برعکس است. Heap کامل است و معمولاً با آرایه نمایش داده می‌شود.</p><div class="concept">در BST شکل درخت به ترتیب ورود داده‌ها وابسته است؛ در بدترین حالت ممکن است شبیه یک لیست شود.</div><p>در آزمایشگاه می‌توانی اعداد دلخواه را درج کنی و شکل BST و پیمایش inorder را ببینی.</p></div>`},
list:{title:'لیست پیوندی',body:`<div class="lesson-content"><p>لیست پیوندی مجموعه‌ای از گره‌هاست که هر گره داده و پیوندی به گره بعدی دارد. برخلاف آرایه، عناصر الزاماً پشت سر هم در حافظه قرار ندارند.</p><h3>انواع</h3><ul><li>یک‌طرفه: هر گره به گره بعدی اشاره می‌کند.</li><li>دوطرفه: هر گره پیوند قبلی و بعدی دارد.</li><li>حلقوی: گره آخر به ابتدای لیست وصل می‌شود.</li></ul><h3>هزینهٔ عملیات</h3><p>دسترسی به عنصر با شمارهٔ دلخواه معمولاً Θ(n) است؛ اما درج یا حذف در ابتدای لیست با داشتن اشاره‌گر مناسب Θ(1) انجام می‌شود.</p></div>`},
graphs:{title:'گراف، BFS و DFS',body:`<div class="lesson-content"><p>گراف از رأس‌ها و یال‌ها تشکیل می‌شود. یال می‌تواند جهت‌دار یا بدون‌جهت و وزن‌دار یا بدون‌وزن باشد.</p><h3>نمایش گراف</h3><p>در ماتریس مجاورت، خانهٔ سطر u و ستون v نشان می‌دهد بین u و v یال وجود دارد یا نه. برای گراف بدون‌وزن مقدار معمولاً صفر یا یک است.</p><h3>BFS</h3><p>پیمایش سطح‌به‌سطح با صف انجام می‌شود. در گراف بدون‌وزن، کوتاه‌ترین فاصله از مبدأ برحسب تعداد یال را پیدا می‌کند.</p><h3>DFS</h3><p>تا جایی که ممکن است در یک مسیر پیش می‌رود و سپس بازمی‌گردد؛ با پشته یا بازگشت پیاده‌سازی می‌شود.</p><div class="concept">در گراف با فهرست مجاورت، BFS و DFS معمولاً در زمان Θ(V+E) اجرا می‌شوند.</div></div>`},
mst:{title:'درخت پوشای کمینه: Prim و Kruskal',body:`<div class="lesson-content"><p>درخت پوشا همهٔ رأس‌های یک گراف همبند را با کمترین وزن کل و بدون دور به هم وصل می‌کند.</p><h3>Kruskal</h3><p>یال‌ها را از کم‌وزن به پر‌وزن مرتب می‌کنیم و هر یالی را که دور ایجاد نکند می‌پذیریم. ساختار Union-Find برای تشخیص اتصال بسیار مفید است.</p><h3>Prim</h3><p>از یک رأس شروع می‌کنیم و هر بار کم‌وزن‌ترین یالی را انتخاب می‌کنیم که درخت فعلی را به رأسی بیرون از آن وصل کند.</p><div class="concept">هر دو الگوریتم برای یافتن MST هستند، اما شیوهٔ گسترش جواب در آن‌ها متفاوت است.</div></div>`},
matrix:{title:'ضرب زنجیره‌ای ماتریس‌ها',body:`<div class="lesson-content"><p>در ضرب چند ماتریس، ترتیب ماتریس‌ها ثابت است اما محل قرار دادن پرانتزها می‌تواند تعداد ضرب‌های اسکالر را تغییر دهد.</p><h3>مثال</h3><p>اگر A ابعاد ۱۰×۳۰ و B ابعاد ۳۰×۵ داشته باشند، هزینهٔ ضرب برابر ۱۰×۳۰×۵ یعنی ۱۵۰۰ ضرب اسکالر است و خروجی ۱۰×۵ خواهد بود.</p><p>در زنجیرهٔ چند ماتریس، برنامه‌ریزی پویا کم‌هزینه‌ترین محل پرانتزگذاری را پیدا می‌کند. رابطهٔ استاندارد:</p><div class="concept"><code>m[i,j] = min(m[i,k] + m[k+1,j] + p[i−1]p[k]p[j])</code></div><p>برای همهٔ kهای ممکن بین i و j کمینه را انتخاب می‌کنیم.</p></div>`},
catalan:{title:'اعداد کاتالان',body:`<div class="lesson-content"><p>اعداد کاتالان در شمارش ساختارهای بازگشتی مانند درخت‌های دودویی کامل از نظر شکل و پرانتزبندی‌های معتبر ظاهر می‌شوند.</p><div class="concept"><code>Cₙ = (1/(n+1)) × binom(2n,n)</code></div><p>چند مقدار آغازین: C₀=1، C₁=1، C₂=2، C₃=5، C₄=14، C₅=42.</p><p>فرمول بازگشتی نیز <code>Cₙ = Σ Cᵢ Cₙ₋₁₋ᵢ</code> برای i از صفر تا n−۱ است.</p></div>`},
paths:{title:'شمارش مسیرها با ماتریس',body:`<div class="lesson-content"><p>اگر A ماتریس مجاورت یک گراف باشد، در گراف بدون‌وزن و با قرارداد معمول، درایهٔ (i,j) از Aᵏ تعداد راه‌پیمایی‌های طول k از رأس i به رأس j را می‌شمارد.</p><div class="concept">A² تعداد راه‌پیمایی‌های دو یالی را می‌دهد؛ A³ تعداد راه‌پیمایی‌های سه یالی را.</div><p>دقت کن: راه‌پیمایی می‌تواند رأس یا یال تکراری داشته باشد. بنابراین «راه‌پیمایی» را با «مسیر ساده» که تکرار رأس ندارد، اشتباه نگیر.</p></div>`},
sorting:{title:'مرتب‌سازی و تحلیل پیچیدگی',body:`<div class="lesson-content"><p>مرتب‌سازی داده‌ها را بر اساس یک کلید مرتب می‌کند. برای تحلیل، تعداد مقایسه‌ها، جابه‌جایی‌ها و حافظهٔ کمکی را بررسی می‌کنیم.</p><h3>چند نمونهٔ مهم</h3><ul><li>Bubble Sort: میانگین و بدترین حالت Θ(n²)، نسخهٔ بهینه با پرچم می‌تواند بهترین حالت Θ(n) داشته باشد.</li><li>Merge Sort: در همهٔ حالت‌ها Θ(n log n)، حافظهٔ کمکی معمولاً Θ(n).</li><li>Heap Sort: Θ(n log n) در بدترین حالت و حافظهٔ کمکی Θ(1) در پیاده‌سازی درجا.</li><li>Quick Sort: میانگین Θ(n log n)، بدترین حالت Θ(n²).</li></ul><div class="concept">در تحلیل، بهترین، میانگین و بدترین حالت را جداگانه بنویس.</div></div>`},
exam:{title:'حل مسئله و آمادگی امتحان',body:`<div class="lesson-content"><p>برای حل سؤال الگوریتمی، اول داده‌ها و خواسته را جدا کن؛ بعد ساختار یا روش مناسب را انتخاب کن و در پایان صحت و پیچیدگی را توضیح بده.</p><h3>چک‌لیست پاسخ تشریحی</h3><ol><li>تعریف متغیرها و فرض‌ها</li><li>شرح ایدهٔ الگوریتم</li><li>اجرای نمونهٔ عددی</li><li>اثبات یا استدلال صحت</li><li>تحلیل زمانی و فضایی</li></ol></div>`}
};
let completedData=[];try{completedData=JSON.parse(localStorage.getItem('algoCompleted')||'[]')}catch(_){completedData=[]}const completed=new Set(Array.isArray(completedData)?completedData:[]);
function updateProgress(){const p=Math.round(completed.size/12*100);$('#progressPercent').textContent=fa(p)+'٪';$('#progressText').textContent=completed.size?fa(completed.size)+' فصل از ۱۲ فصل مطالعه شده':'هنوز فصلی را کامل نکرده‌ای'}
updateProgress();
$$('.open-lesson').forEach(b=>b.addEventListener('click',()=>openLesson(b.dataset.lesson)));
function openLesson(key){const l=lessons[key];if(!l)return;$('#lessonTitle').textContent=l.title;$('#lessonBody').innerHTML=l.body;$('#lessonComplete').dataset.key=key;$('#lessonComplete').textContent=completed.has(key)?'این فصل مطالعه شده ✓':'علامت‌گذاری به‌عنوان مطالعه‌شده ✓';$('#lessonModal').classList.remove('hidden')}
function closeLesson(){$('#lessonModal').classList.add('hidden')}
['modalClose','modalX','lessonClose'].forEach(id=>$('#'+id).addEventListener('click',closeLesson));
$('#lessonComplete').addEventListener('click',()=>{completed.add($('#lessonComplete').dataset.key);localStorage.setItem('algoCompleted',JSON.stringify([...completed]));updateProgress();$('#lessonComplete').textContent='ثبت شد ✓'});
$$('.track-item').forEach(b=>b.addEventListener('click',()=>{$$('.track-item').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');$$('.course-card').forEach(c=>c.classList.toggle('hidden',b.dataset.filter!=='all'&&c.dataset.category!==b.dataset.filter))}));
$('#menuBtn').addEventListener('click',()=>$('.main-nav').classList.toggle('open'));$$('.main-nav a').forEach(a=>a.addEventListener('click',()=>$('.main-nav').classList.remove('open')));
$$('.lab-tab').forEach(b=>b.addEventListener('click',()=>{$$('.lab-tab').forEach(x=>x.classList.toggle('active',x===b));['hanoi','bst','complexity'].forEach(k=>$('#'+k+'Panel').classList.toggle('hidden',k!==b.dataset.lab))}));
let disks=4,pegs=[],moves=[],moveIndex=0,autoTimer=null;
function hanoiMoves(n,a=0,b=2,c=1,out=[]){if(n===0)return out;hanoiMoves(n-1,a,c,b,out);out.push([a,b]);hanoiMoves(n-1,c,b,a,out);return out}
function drawHanoi(){const nodes=$$('.peg');nodes.forEach((node,i)=>{node.innerHTML='';pegs[i].forEach((d,j)=>{const el=document.createElement('i');el.className='disk';el.style.width=(35+d*22)+'px';el.style.background='linear-gradient(90deg,hsl('+(255+d*13)+',65%,48%),hsl('+(270+d*13)+',85%,75%))';node.appendChild(el)})});$('#hanoiCounter').textContent=fa(moveIndex)+' حرکت';$('#hanoiStatus').textContent=moveIndex===moves.length?'همهٔ دیسک‌ها به مقصد رسیدند.':moveIndex?'حرکت '+fa(moveIndex)+' از '+fa(moves.length):'برای دیدن راه‌حل، شروع خودکار یا حرکت بعدی را انتخاب کن.'}
function resetHanoi(){clearInterval(autoTimer);autoTimer=null;disks=+$('#diskCount').value;pegs=[Array.from({length:disks},(_,i)=>disks-i),[],[]];moves=hanoiMoves(disks);moveIndex=0;drawHanoi()}
function nextHanoi(){if(moveIndex>=moves.length)return;const [a,b]=moves[moveIndex++];pegs[b].push(pegs[a].pop());drawHanoi()}
$('#diskCount').addEventListener('change',resetHanoi);$('#hanoiReset').addEventListener('click',resetHanoi);$('#hanoiNext').addEventListener('click',nextHanoi);$('#hanoiStart').addEventListener('click',()=>{if(autoTimer){clearInterval(autoTimer);autoTimer=null;$('#hanoiStart').textContent='ادامهٔ حل خودکار';return}if(moveIndex>=moves.length)resetHanoi();$('#hanoiStart').textContent='توقف';autoTimer=setInterval(()=>{nextHanoi();if(moveIndex>=moves.length){clearInterval(autoTimer);autoTimer=null;$('#hanoiStart').textContent='شروع دوباره'}},650)});resetHanoi();
let bst=null;
function insertNode(root,v){if(!root)return {v,left:null,right:null};if(v<root.v)root.left=insertNode(root.left,v);else if(v>root.v)root.right=insertNode(root.right,v);return root}
function inorder(n,a=[]){if(n){inorder(n.left,a);a.push(n.v);inorder(n.right,a)}return a}function preorder(n,a=[]){if(n){a.push(n.v);preorder(n.left,a);preorder(n.right,a)}return a}function postorder(n,a=[]){if(n){postorder(n.left,a);postorder(n.right,a);a.push(n.v)}return a}
function deleteBST(root,v){
 if(!root)return null;
 if(v<root.v)root.left=deleteBST(root.left,v);
 else if(v>root.v)root.right=deleteBST(root.right,v);
 else{
  if(!root.left)return root.right;
  if(!root.right)return root.left;
  let successor=root.right;
  while(successor.left)successor=successor.left;
  root.v=successor.v;
  root.right=deleteBST(root.right,successor.v);
 }
 return root;
}

function drawBST(){const canvas=$('#bstCanvas');if(!bst){canvas.innerHTML='<div class="empty-state">برای ساخت درخت، چند عدد وارد کن.</div>';$('#bstOrder').textContent='—';return}let nodes=[],edges=[];function walk(n,depth=0,x=0,min=-1,max=1){if(!n)return;nodes.push({v:n.v,x,y:depth});if(n.left){edges.push([{x,y:depth},{x:(min+x)/2,y:depth+1}]);walk(n.left,depth+1,(min+x)/2,min,x)}if(n.right){edges.push([{x,y:depth},{x:(x+max)/2,y:depth+1}]);walk(n.right,depth+1,(x+max)/2,x,max)}}walk(bst);let maxDepth=Math.max(...nodes.map(n=>n.y),1),w=600,h=(maxDepth+1)*75+30;let svg='<svg class="tree-svg" viewBox="0 0 '+w+' '+h+'">';edges.forEach(e=>{let x1=300+e[0].x*260,y1=35+e[0].y*75,x2=300+e[1].x*260,y2=35+e[1].y*75;svg+='<line class="edge" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"/>'});nodes.forEach(n=>{svg+='<circle class="node-circle" cx="'+(300+n.x*260)+'" cy="'+(35+n.y*75)+'" r="20"/><text class="node-text" x="'+(300+n.x*260)+'" y="'+(35+n.y*75)+'">'+n.v+'</text>'});svg+='</svg>';canvas.innerHTML=svg;$('#bstOrder').textContent='پیش‌وند: '+preorder(bst).join('، ')+' | میان‌وند: '+inorder(bst).join('، ')+' | پس‌وند: '+postorder(bst).join('، ')}
$('#bstInsert').addEventListener('click',()=>{const v=+$('#bstValue').value;if(!$('#bstValue').value)return;bst=insertNode(bst,v);$('#bstStatus').textContent='عدد '+fa(v)+' درج شد.';$('#bstValue').value='';drawBST()});
$('#bstSearch').addEventListener('click',()=>{const v=+$('#bstValue').value;let n=bst;while(n&&n.v!==v)n=v<n.v?n.left:n.right;$('#bstStatus').textContent=n?'عدد '+fa(v)+' در درخت وجود دارد.':'این عدد در درخت پیدا نشد.'});
$('#bstDelete').addEventListener('click',()=>{if(!$('#bstValue').value)return;const v=+$('#bstValue').value;const before=inorder(bst).length;bst=deleteBST(bst,v);$('#bstStatus').textContent=before===inorder(bst).length?'مقدار '+fa(v)+' در درخت نبود.':'مقدار '+fa(v)+' حذف شد.';drawBST()});
$('#bstReset').addEventListener('click',()=>{bst=null;drawBST();$('#bstStatus').textContent='درخت پاک شد.'});
function updateGrowth(){const n=+$('#inputSize').value,t=$('#functionType').value;const f={log:Math.log2(n),linear:n,nlogn:n*Math.log2(n),square:n*n,exponential:Math.pow(2,Math.min(n,30))}[t];$('#inputSizeValue').textContent=fa(n);$('#growthValue').textContent=fa(Math.round(f*100)/100);$('#growthFormula').textContent='f(n) = '+({log:'log₂ n',linear:'n',nlogn:'n log₂ n',square:'n²',exponential:'2ⁿ'}[t]);const vals=Array.from({length:20},(_,i)=>{let x=i+1;return {log:Math.log2(x),linear:x,nlogn:x*Math.log2(x),square:x*x,exponential:Math.pow(2,Math.min(x,20))}[t]});let max=Math.max(...vals);$('#growthBars').innerHTML=vals.map(v=>'<i style="height:'+Math.max(3,v/max*100)+'%"></i>').join('');$('#growthExplain').textContent=({log:'رشد لگاریتمی بسیار آهسته است؛ با هر بار دو برابر شدن ورودی، مقدار تابع فقط یک واحد زیاد می‌شود.',linear:'در تابع خطی، با دو برابر شدن ورودی، مقدار کار نیز دو برابر می‌شود.',nlogn:'n log n از خطی سریع‌تر و از درجهٔ دوم آهسته‌تر رشد می‌کند؛ نمونهٔ رایج آن Merge Sort است.',square:'رشد درجهٔ دوم با دو برابر شدن ورودی تقریباً چهار برابر می‌شود.',exponential:'رشد نمایی بسیار سریع است؛ اضافه شدن یک واحد به ورودی، مقدار تابع را دو برابر می‌کند.'})[t]}
$('#inputSize').addEventListener('input',updateGrowth);$('#functionType').addEventListener('change',updateGrowth);updateGrowth();
$('#quizOptions').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$$('#quizOptions button').forEach(x=>{x.disabled=true;if(x.dataset.answer==='b')x.classList.add('correct')});if(b.dataset.answer!=='b')b.classList.add('wrong');$('#quizFeedback').textContent=b.dataset.answer==='b'?'درست است. در هر مرحله، دو مسئلهٔ n−1 دیسکی حل می‌شود و یک حرکت برای دیسک بزرگ داریم: T(n)=2T(n−1)+1؛ پاسخ ۲ⁿ−۱ است.':'این گزینه درست نیست. راهبرد هانوی دو بار مسئلهٔ n−1 دیسکی را حل می‌کند و یک حرکت میانی دارد؛ پس T(n)=2T(n−1)+1 و جواب ۲ⁿ−۱ می‌شود.'});
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));

/* نصب‌پذیری وب‌اپ: نمایش دکمه فقط وقتی مرورگر نصب مستقیم را پشتیبانی کند. */
(()=>{
 const button=document.getElementById('installAppBtn');
 const status=document.getElementById('installStatus');
 if(!button)return;
 let pendingInstall=null;
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  pendingInstall=event;
  button.hidden=false;
  button.disabled=false;
 });
 button.addEventListener('click',async()=>{
  if(!pendingInstall){
   status.textContent='برای نصب، منوی مرورگر را باز کن و گزینهٔ «نصب برنامه» را انتخاب کن.';
   return;
  }
  button.disabled=true;
  try{
   await pendingInstall.prompt();
   const choice=await pendingInstall.userChoice;
   if(choice&&choice.outcome==='accepted')status.textContent='درخواست نصب پذیرفته شد؛ آیکون آکادمی به دستگاهت اضافه می‌شود.';
   else status.textContent='نصب انجام نشد؛ هر زمان خواستی از منوی مرورگر دوباره اقدام کن.';
  }catch(_){
   status.textContent='مرورگر نصب مستقیم را کامل نکرد؛ از منوی مرورگر گزینهٔ نصب را انتخاب کن.';
  }finally{
   pendingInstall=null;
   button.hidden=true;
   button.disabled=false;
  }
 });
 window.addEventListener('appinstalled',()=>{
  button.hidden=true;
  status.textContent='آکادمی روی این دستگاه نصب شده است.';
 });
})();
