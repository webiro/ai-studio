# Testing

## سطح‌ها

| سطح | فرمان | نیاز |
|---|---|---|
| Unit | `corepack pnpm test` | بدون دیتابیس |
| Integration | `corepack pnpm test:integration` | `TEST_DATABASE_URL` migrate‌شده |
| E2E | `corepack pnpm test:e2e` | Next.js + دیتابیس آزمایشی |
| Build | `corepack pnpm build` | environment معتبر |

## پوشش Unit

- نقش‌ها و سلسله‌مراتب مجوز workspace
- validation نام، slug، ایمیل، نقش و وضعیت عضو
- سیاست فعال‌بودن حساب برای نشست
- mount مسیر Better Auth
- ارسال متن ایمیل، نبود تنظیم و normalize خطای Resend
- سلامت سرویس، i18n و utilityها
- اعتبارسنجی نام، MIME، حجم و extension اسناد
- signature فایل‌های PDF/DOCX/TXT/MD/HTML/CSV/JSON/XML
- schema پروژه، Knowledge Base، آپلود و شناسه‌های tenant
- نرمال‌سازی غیرمخرب Unicode فارسی/عربی و حفظ متن خام
- parserهای هشت فرمت و metadata صفحه/عنوان/منبع
- چهار استراتژی chunking، سقف اندازه، overlap، fallback عنوان‌دار، حفظ مقدمه و قطعهٔ کوتاه
- متن بلند بدون separator، حفظ whitespace در preformatted و محدودیت ردیف/ستون CSV و حجم بازشدهٔ DOCX
- token estimate، content hash و خطاهای ساختار/encoding/متن خالی

## پوشش Integration

تست‌های PostgreSQL واقعی اجرا می‌شوند و شامل موارد زیر‌اند:

- وجود pgvector و schema نسخه‌دار با حداقل ۳۲ جدول
- اعمال قید تطابق `dimensions` با `vector_dims`
- جلوگیری از خواندن project/document/conversation/API key بین tenantها
- جلوگیری از ایجاد document/conversation با منابع tenant دیگر
- جلوگیری از revoke کلید tenant دیگر
- ذخیرهٔ فقط SHA-256 برای API key و invitation token
- رد membership معلق و کاربر غیرفعال
- پذیرش دعوت فقط برای ایمیل دعوت‌شده و رد replay
- مرز نقش owner/admin و جلوگیری از self-update
- محدود بودن token آپلود به مسیر، MIME، حجم، مهلت و مالکیت جلسه
- محاسبهٔ SHA-256 سمت سرور، idempotency و تشخیص تکراری هم‌زمان
- پاکسازی فایل نامعتبر/منقضی و جلوگیری از حذف Blob مستانی با URL جعلی
- دانلود مجاز viewer، حذف soft، وضعیت version و پیگیری شکست پاکسازی Blob
- تبدیل برخوردهای هم‌زمان slug/نام به خطاهای پایدار
- ذخیرهٔ واقعی chunk، stage/event job، audit و pagination ingestion
- تغییر استراتژی و بازگشت به استراتژی قبلی با idempotency صحیح
- بازیابی job قدیمی و افزایش attempt بدون بازنویسی نتیجه توسط اجرای قبلی
- رد ingestion هم‌زمان برای استراتژی یکسان و متفاوت
- اتصال جدیدترین پروفایل فعال embedding و ثبت snapshot آن روی chunk
- ثبت وضعیت failed امن برای JSON عمیق و رد ingestion هم‌زمان
- رد viewer/outsider در ingestion و chunk listing و جلوگیری از دسترسی cross-tenant

تست‌ها fixtureهای خود را با شناسهٔ تصادفی ایجاد و در پایان پاک می‌کنند. `TEST_DATABASE_URL` باید فقط به دیتابیس آزمایشی قابل‌دump اشاره کند.

## پوشش E2E

- render فارسی با RTL و سلامت زنده
- theme و تعویض locale بدون از دست رفتن مسیر
- منوی موبایل و بستن Sheet
- redirect کاربر ناشناس از workspace به sign-in
- ورود با حساب verified واقعی
- ساخت workspace از رابط فارسی
- صدور invitation و نمایش پیوند واقعی
- redirect کاربر ناشناس از کتابخانهٔ دانش و رد API ناشناس
- ساخت project و Knowledge Base از UI فارسی
- رد پسوند فایل نامجاز و نمایش خطای Blob پیکربندی‌نشده
- تعویض زبان در مسیر دانش و نبود horizontal overflow در موبایل
- انتخاب استراتژی heading-aware، پردازش سند و نمایش پیام موفق واقعی
- باز کردن chunk explorer و بررسی محتوا، source و heading در موبایل

## اجرای محلی

```bash
corepack pnpm test
TEST_DATABASE_URL='postgresql://user:password@127.0.0.1:5432/webiro_test' \
  corepack pnpm test:integration
TEST_DATABASE_URL='postgresql://user:password@127.0.0.1:5432/webiro_test' \
  PLAYWRIGHT_CHANNEL=chrome corepack pnpm test:e2e
```

اگر CDN پلی‌رایت مسدود باشد، Chrome نصب‌شده با `PLAYWRIGHT_CHANNEL=chrome` استفاده می‌شود. برای اجرای تست‌ها روی سرور در حال اجرا، `PLAYWRIGHT_BASE_URL` تنظیم شود تا Playwright سرور جدید نسازد. تست E2E-auth در نبود `TEST_DATABASE_URL` skip می‌شود؛ بنابراین این تست‌ها فقط با دیتابیس آزمایشی «پاسشده» محسوب می‌شوند.

## قواعد Definition of Done

- هیچ تست fail یا skip ناخواسته‌ای باقی نماند.
- `format:check`، `lint`، `typecheck`، unit، integration، E2E و build موفق باشند.
- رفتار مرورگر در مسیر طلایی و حالت خطا بررسی شود.
- دادهٔ mock در Production استفاده نشود.
- نتیجه و محدودیت‌ها در `tasks.md` ثبت شود.
