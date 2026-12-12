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
  assert.ok(await page.locator('#install').count(),'راهنمای نصب نمایش داده نشده است');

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

  await page.locator('#mockExamStart').click();
  await page.waitForSelector('#mockExamQuestion h4');
  assert.ok(await page.locator('#mockExamQuestion [data-mock-choice]').count()===4,'گزینه‌های آزمون جامع نمایش داده نشدند');
  await page.locator('#mockExamQuestion [data-mock-choice]').first().click();
  assert.ok(await page.locator('#mockExamQuestion [data-mock-choice].selected').count()===1,'ثبت پاسخ آزمون جامع کار نمی‌کند');
  assert.ok(await page.locator('#mockExamPrev').isDisabled(),'سؤال قبلی در سؤال اول باید غیرفعال باشد');
  await page.locator('#mockExamNext').click();

  const registration=await page.evaluate(async()=>!!(await navigator.serviceWorker.ready).active);
  assert.ok(registration,'Service Worker فعال نشد');
  await page.reload({waitUntil:'networkidle'});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForSelector('.course-card');
  assert.equal(await page.locator('.course-card').count(),12,'صفحه در حالت آفلاین کامل بارگذاری نشد');
  await page.locator('.open-lesson[data-lesson="math"]').click();
  await page.waitForSelector('#lessonModal:not(.hidden)');
  assert.ok(await page.locator('.deep-section').count()>=9,'درس‌ها در حالت آفلاین در دسترس نیستند');
  await page.context().setOffline(false);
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
  console.log('PASS: desktop, mobile, 12 chapters, beginner lesson, quizzes, written answers, labs, mock exam, PWA install guide and offline reload.');
} finally {
  await browser.close();
}
