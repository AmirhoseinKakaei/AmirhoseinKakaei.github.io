import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true});
const errors=[];
try {
  const page=await browser.newPage({viewport:{width:1365,height:900}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
  await page.waitForSelector('.course-card');
  assert.equal(await page.locator('.course-card').count(),12,'باید ۱۲ فصل نمایش داده شود');
  assert.ok(await page.title().then(t=>t.includes('ALGO ACADEMY')),'عنوان صفحه درست نیست');
  assert.ok(await page.locator('#account').count(),'بخش حساب و همگام‌سازی نمایش داده نشده است');

  await page.locator('#globalSearch').fill('تعریف بازگشت');
  await page.waitForSelector('#searchResults .search-result');
  assert.ok((await page.locator('#searchResults').textContent()).includes('تعریف بازگشت'),'جست‌وجوی سراسری بخش‌های داخل درس را پیدا نمی‌کند');
  await page.locator('#searchResults .search-result').first().click();
  await page.waitForSelector('#lessonModal:not(.hidden)');
  assert.ok((await page.locator('#lessonModal').textContent()).includes('بازگشت'),'نتیجهٔ جست‌وجو فصل مرتبط را باز نکرد');
  await page.locator('#lessonClose').click();
  await page.waitForFunction(()=>document.querySelector('#lessonModal').classList.contains('hidden'));

  await page.locator('.open-lesson[data-lesson="math"]').click();
  await page.waitForSelector('#lessonModal:not(.hidden)');
  assert.ok(await page.locator('.deep-section').count()>=9,'درس عمیق ریاضی بارگذاری نشده است');
  assert.equal(await page.locator('.written-solution').count(),25,'تمرین‌های تشریحی فصل ریاضی کامل بارگذاری نشده‌اند');
  assert.ok(await page.locator('#beginnerStage .beginner-step-title').count(),'گام آموزش پایه نمایش داده نشده است');
  await page.locator('#beginnerNext').click();
  assert.ok((await page.locator('#beginnerProgress').textContent()).includes('۲'),'حرکت بین گام‌های آموزش پایه کار نمی‌کند');
  await page.locator('#beginnerReveal').click();
  assert.equal(await page.locator('#beginnerAnswer').isHidden(),false,'نمایش پاسخ خودآزمایی کار نمی‌کند');
  await page.locator('#beginnerPersonalNote').fill('یادداشت آزمایشی');
  await page.locator('#saveBeginnerNote').click();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('algoBeginnerNotes')).math),'یادداشت آزمایشی','ذخیرهٔ یادداشت کار نمی‌کند');
  await page.locator('#lessonFontUp').click();
  assert.ok(await page.locator('#beginnerStage').evaluate(el=>parseFloat(el.style.fontSize)>13),'تنظیم اندازهٔ متن کار نمی‌کند');

  await page.locator('#deepQuizNext').click();
  await page.locator('#deepQuizQuestion [data-choice]').first().click();
  assert.ok((await page.locator('#deepQuizFeedback').textContent()).length>15,'بازخورد آزمون فصل نمایش داده نمی‌شود');
  await page.locator('.written-solution').first().locator('summary').click();
  assert.ok(await page.locator('.written-solution').first().locator('.written-answer').isVisible(),'پاسخ تشریحی باز نمی‌شود');
  await page.locator('#lessonClose').click();
  await page.waitForFunction(()=>document.querySelector('#lessonModal').classList.contains('hidden'));

  const chapterKeys=await page.locator('.open-lesson').evaluateAll(buttons=>buttons.map(button=>button.dataset.lesson));
  assert.equal(chapterKeys.length,12,'دکمهٔ ورود به هر ۱۲ فصل باید وجود داشته باشد');
  for(const key of chapterKeys){
    await page.locator('.open-lesson[data-lesson="'+key+'"]').click();
    await page.waitForSelector('#lessonModal:not(.hidden)');
    assert.ok(await page.locator('.deep-section').count()>=9,'بخش‌های درس برای فصل '+key+' ناقص است');
    assert.ok(await page.locator('.written-solution').count()>=25,'تمرین‌های تشریحی فصل '+key+' ناقص است');
    await page.locator('#lessonClose').click();
    await page.waitForFunction(()=>document.querySelector('#lessonModal').classList.contains('hidden'));
  }

  await page.locator('.lab-tab[data-lab="hanoi"]').click();
  await page.locator('#hanoiNext').click();
  assert.ok((await page.locator('#hanoiCounter').textContent()).includes('۱'),'شبیه‌ساز هانوی حرکت را اجرا نکرد');
  await page.locator('.lab-tab[data-lab="bst"]').click();
  for(const value of ['50','30','70','60','80','65']){
    await page.locator('#bstValue').fill(value);
    await page.locator('#bstInsert').click();
  }
  await page.locator('#bstValue').fill('30');
  await page.locator('#bstDelete').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('حذف شد'),'حذف برگ BST اجرا نشد');
  await page.locator('#bstValue').fill('30');
  await page.locator('#bstSearch').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('پیدا نشد'),'برگ حذف‌شده هنوز در BST پیدا می‌شود');
  await page.locator('#bstValue').fill('60');
  await page.locator('#bstDelete').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('حذف شد'),'حذف گرهٔ یک‌فرزندی BST اجرا نشد');
  await page.locator('#bstValue').fill('65');
  await page.locator('#bstSearch').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('وجود دارد'),'فرزند گرهٔ حذف‌شده حفظ نشده است');
  await page.locator('#bstValue').fill('70');
  await page.locator('#bstDelete').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('حذف شد'),'حذف گرهٔ دو‌فرزندی BST اجرا نشد');
  await page.locator('#bstValue').fill('80');
  await page.locator('#bstSearch').click();
  assert.ok((await page.locator('#bstStatus').textContent()).includes('وجود دارد'),'زیر‌درخت راست پس از حذف گرهٔ دو‌فرزندی آسیب دیده است');

  await page.locator('#mockExamCount').selectOption('30');
  await page.locator('#mockExamStart').click();
  await page.waitForSelector('#mockExamQuestion h4');
  assert.ok(await page.locator('#mockExamQuestion [data-mock-choice]').count()===4,'گزینه‌های آزمون جامع نمایش داده نشدند');
  assert.ok(await page.locator('#mockExamPrev').isDisabled(),'سؤال قبلی در سؤال اول باید غیرفعال باشد');
  for(let i=0;i<30;i++){
    await page.locator('#mockExamQuestion [data-mock-choice]').first().click();
    assert.ok(await page.locator('#mockExamQuestion [data-mock-choice].selected').count()===1,'ثبت پاسخ آزمون جامع کار نمی‌کند');
    await page.locator('#mockExamNext').click();
  }
  await page.waitForSelector('#mockExamResult:not(.hidden)');
  assert.equal(await page.locator('.mock-exam-review details').count(),30,'پاسخ‌نامهٔ تشریحی همهٔ ۳۰ سؤال نمایش داده نشد');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('algoMockExamHistory')).length>0),true,'سابقهٔ آزمون جامع ذخیره نشد');

  await page.locator('#extraLabs').scrollIntoViewIfNeeded();
  await page.locator('#runGraph').click();
  assert.ok((await page.locator('#graphResult').textContent()).includes('A ← B ← C ← D ← E ← F'),'ترتیب BFS نادرست است');
  await page.locator('#graphMethod').selectOption('dfs');
  await page.locator('#runGraph').click();
  assert.ok((await page.locator('#graphResult').textContent()).includes('A ← B ← D ← E ← F ← C'),'ترتیب DFS نادرست است');

  await page.locator('.extra-tabs button[data-tool="heap"]').click();
  await page.locator('#heapValue').fill('42');
  await page.locator('#heapAdd').click();
  await page.locator('#heapValue').fill('70');
  await page.locator('#heapAdd').click();
  assert.ok((await page.locator('#heapView').textContent()).includes('۷۰'),'درج Max-Heap بیشینه را به ریشه نبرد');
  await page.locator('#heapPop').click();
  assert.ok((await page.locator('#heapView').textContent()).includes('۴۲'),'حذف بیشینه از Heap، ریشهٔ بعدی را درست انتخاب نکرد');

  await page.locator('.extra-tabs button[data-tool="matrix"]').click();
  await page.locator('#matrixSolve').click();
  assert.ok((await page.locator('#matrixResult').textContent()).includes('۴۵۰۰'),'محاسبهٔ زنجیرهٔ ماتریس اجرا نشد');

  await page.locator('.extra-tabs button[data-tool="mst"]').click();
  await page.locator('#mstRun').click();
  assert.ok((await page.locator('#mstResult').textContent()).includes('وزن کل: ۹'),'Kruskal وزن درخت پوشای کمینه را نادرست محاسبه کرد');
  await page.locator('#mstMethod').selectOption('prim');
  await page.locator('#mstRun').click();
  assert.ok((await page.locator('#mstResult').textContent()).includes('وزن کل: ۹'),'Prim وزن درخت پوشای کمینه را نادرست محاسبه کرد');

  await page.locator('.extra-tabs button[data-tool="paths"]').click();
  await page.locator('#pathRun').click();
  assert.ok((await page.locator('#pathResult').textContent()).includes('۲'),'شمارش راه‌پیمایی‌های دو یالی از A به A باید ۲ باشد');

  await page.locator('.extra-tabs button[data-tool="list"]').click();
  await page.locator('#listValue').fill('7');
  await page.locator('#listAdd').click();
  assert.ok((await page.locator('#listView').textContent()).includes('۷'),'افزودن گره به لیست پیوندی اجرا نشد');
  await page.locator('#listValue').fill('7');
  await page.locator('#listDelete').click();
  assert.ok((await page.locator('#listView').textContent()).includes('مقدار حذف شد'),'حذف گره از لیست پیوندی اجرا نشد');

  await page.locator('.extra-tabs button[data-tool="sort"]').click();
  await page.locator('#sortRun').click();
  assert.ok((await page.locator('#sortResult').textContent()).includes('۲، ۳، ۴، ۶، ۷، ۸، ۹'),'مرتب‌سازی حبابی خروجی صعودی نادرست داد');

  await page.locator('.ultimate-tab[data-pane="calculators"]').click();
  await page.locator('#masterSolve').click();
  assert.ok((await page.locator('#masterResult').textContent()).includes('Θ'),'ماشین‌حساب قضیهٔ Master نتیجه تولید نکرد');
  await page.locator('#charSolve').click();
  assert.ok((await page.locator('#charResult').textContent()).includes('r₁'),'ماشین‌حساب معادلهٔ مشخصه اجرا نشد');

  await page.locator('.ultimate-tab[data-pane="adaptive"]').click();
  await page.locator('#adaptiveChapter').selectOption('math');
  await page.locator('#adaptiveCount').selectOption('1');
  await page.locator('#adaptiveStart').click();
  await page.waitForSelector('#adaptiveQuestion [data-adaptive-choice]');
  for(let i=0;i<1;i++){
    await page.waitForFunction(()=>[...document.querySelectorAll('#adaptiveQuestion [data-adaptive-choice]')].some(button=>!button.disabled));
    await page.locator('#adaptiveQuestion [data-adaptive-choice]').first().click();
    await page.waitForSelector('#adaptiveResult:not(.hidden)');
  }
  await page.waitForSelector('#adaptiveResult:not(.hidden)');
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('algoQuizHistory')||'[]').length>0),'تاریخچهٔ آزمون تطبیقی ذخیره نشد');

  await page.locator('.ultimate-tab[data-pane="code"]').click();
  await page.locator('#codeExample').selectOption('hello');
  await page.locator('#codeRun').click();
  await page.waitForFunction(()=>document.querySelector('#codeStatus')?.textContent==='پایان اجرا'||document.querySelector('#codeStatus')?.textContent==='خطا',null,{timeout:5000});
  assert.ok((await page.locator('#codeOutput').textContent()).includes('سلام از ALGO ACADEMY'),'محیط اجرای JavaScript خروجی نمونه تولید نکرد');

  await page.locator('.ultimate-tab[data-pane="planner"]').click();
  const futureDate=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+10);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});
  await page.locator('#planDate').fill(futureDate);
  await page.locator('#planGenerate').click();
  assert.ok((await page.locator('#planResult').textContent()).includes('روز'),'برنامه‌ریز امتحان برنامه تولید نکرد');

  await page.close();

  const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  mobile.on('pageerror',e=>errors.push(e.message));
  await mobile.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
  const width=await mobile.evaluate(()=>({viewport:document.documentElement.clientWidth,content:document.documentElement.scrollWidth,offenders:[...document.querySelectorAll('body *')].map(el=>{const r=el.getBoundingClientRect();return {tag:el.tagName,id:el.id,cls:typeof el.className==='string'?el.className:'',left:Math.round(r.left),right:Math.round(r.right),width:Math.round(r.width),scrollWidth:el.scrollWidth}}).filter(x=>x.right>innerWidth+2||x.left< -2).sort((a,b)=>b.right-a.right).slice(0,25)}));
  assert.ok(width.content<=width.viewport+2,'صفحه در موبایل اسکرول افقی ناخواسته دارد: '+JSON.stringify(width));
  await mobile.locator('.open-lesson[data-lesson="math"]').click();
  await mobile.waitForSelector('#lessonModal:not(.hidden)');
  const modal=await mobile.locator('.lesson-sheet').evaluate(el=>({width:el.getBoundingClientRect().width,viewport:document.documentElement.clientWidth}));
  assert.ok(modal.width<=modal.viewport+2,'پنجرهٔ درس از عرض موبایل بیرون زده است');
  await mobile.locator('#lessonFontUp').click();
  assert.ok(await mobile.locator('#beginnerStage').evaluate(el=>parseFloat(el.style.fontSize)>13),'کنترل اندازهٔ متن در موبایل کار نمی‌کند');
  await mobile.close();

  assert.deepEqual(errors,[],'خطای JavaScript در مرورگر: '+errors.join(' | '));
  console.log('PASS: desktop, mobile, 12 chapters, beginner lesson, quizzes, written answers, labs, mock exam, account and cloud-sync UI.');
} finally {
  await browser.close();
}
