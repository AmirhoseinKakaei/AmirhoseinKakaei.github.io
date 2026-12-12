# راهنمای جایگزینی نسخهٔ نهایی ALGO ACADEMY

## سایت GitHub Pages
1. فایل ZIP را روی رایانه استخراج کن.
2. وارد مخزن `AmirhoseinKakaei/Amirhoseinkakaei.github.io` شو.
3. فایل‌های داخل ZIP را (نه خود فایل ZIP و نه پوشهٔ مادر) در ریشهٔ مخزن جایگزین کن.
4. `Commit changes` را بزن و در تب Actions موفقیت انتشار Pages را بررسی کن.
5. آدرس سایت: https://amirhoseinkakaei.github.io/

## Cloudflare Worker
1. فایل جداگانهٔ `ALGO_ACADEMY_WORKER_FINAL.js` را باز کن و تمام محتوایش را در Worker با نام `algo-academy-api` جایگزین کن.
2. Binding موجود `DB` و متغیر `ALLOWED_ORIGINS=https://amirhoseinkakaei.github.io` را حفظ کن.
3. اگر پنل مدیریت لازم است، `ADMIN_EMAILS` را با ایمیل مدیران واقعی تنظیم کن.
4. Deploy کن و از خود سایت ثبت‌نام، ورود، همگام‌سازی و اتاق رقابت را آزمایش کن.

**مهم:** دیتابیس D1 فعلی را حذف یا از نو ایجاد نکن. این بسته حاوی schema تکرارپذیر است، اما چون جدول‌های فعلی قبلاً ساخته شده‌اند، برای این جایگزینی نیازی به حذف داده‌ها نیست. فایل ZIP را به‌عنوان یک فایل در مخزن بارگذاری نکن؛ GitHub Pages فایل‌های داخل ZIP را خودکار استخراج نمی‌کند.
