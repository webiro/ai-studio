# Security

## احراز هویت و نشست

- Better Auth با email/password، حداقل طول گذرواژه ۱۲ نویسه و الزام تأیید ایمیل.
- session در کوکی HttpOnly ذخیره می‌شود؛ cookie در Production از Secure استفاده می‌کند.
- بازیابی گذرواژه token یک‌بارمصرف با انقضای یک‌ساعته و revoke نشست‌ها دارد.
- ساخت نشست کاربر غیرفعال رد می‌شود و `getSession` نیز کاربر غیرفعال را به‌صورت effective null برمی‌گرداند.
- rate limit پایه برای مسیرهای Better Auth فعال است.

## جداسازی چندمستأجری

- هر entity مالک‌دار `workspace_id` صریح دارد.
- membership فعال، workspace فعال و کاربر فعال در `requireWorkspaceAccess` بررسی می‌شوند.
- نقش‌ها: `owner`، `admin`، `member`، `viewer`.
- مجوزها با نقش‌های متمرکز و سمت سرور اعمال می‌شوند.
- repositoryهای project/document/conversation/API key در هر read/write شرط workspace دارند.
- مرتبط‌بودن project و Knowledge Base یا assistant پیش از ایجاد رکورد بررسی می‌شود.
- دانستن UUID رکورد tenant دیگر دسترسی ایجاد نمی‌کند؛ نتیجهٔ get ناموجود یا null است.

## invitation و API key

- token دعوت با `randomBytes(32)` تولید و فقط SHA-256 آن ذخیره می‌شود.
- دعوت هفت روز اعتبار دارد و فقط برای ایمیل همان حساب پذیرفته می‌شود.
- پذیرش دعوت و ایجاد membership در یک تراکنش انجام می‌شود.
- API key خام فقط یک‌بار در پاسخ ایجاد برمی‌گردد؛ دیتابیس فقط hash و prefix کوتاه را نگه می‌دارد.
- revoke در repository با workspace scope اجرا می‌شود.

## دیتابیس و credential

- Drizzle با پارامترهای bound و schema نسخه‌دار استفاده می‌کند.
- driver سرورلس‌های Neon transaction پشتیبانی می‌کند؛ Neon HTTP استفاده نمی‌شود.
- تا زمان پیاده‌سازی فاز هفت، credential واقعی provider در محصول فعال ذخیره نمی‌شود.
- AES-256-GCM با key version الزامی است؛ الگوریتم رمزنگاری یا hashing دستی ممنوع است.
- Secret واقعی در Git، client bundle، log یا پیام خطا ثبت نمی‌شود.

## ورودی و محتوا

- ورودی‌های workspace، عضو، پروژه، Knowledge Base، آپلود و strategy/chunk pagination با Zod اعتبارسنجی می‌شوند.
- خطاهای دیتابیس، parser و provider به کدهای امن و بدون جزئیات حساس normalize می‌شوند.
- اسناد آپلودی دادهٔ untrusted هستند؛ حجم، MIME، extension، UTF-8 و signature فایل در client و سرور بررسی می‌شوند.
- PDF حداکثر ۵۰۰ صفحه؛ JSON/XML حداکثر عمق ۶۴ و ۵۰٬۰۰۰ block؛ CSV حداکثر ۵۰٬۰۰۰ ردیف و ۱٬۰۰۰ ستون؛ DOCX حداکثر ۱۰٬۰۰۰ entry و ۱۰۰ مگابایت حجم بازشدهٔ archive دارند تا منابع پردازش مصرف نشوند.
- HTML/DOCX نیز سقف تعداد block و کاراکتر متن دارند؛ متن preformatted فقط در whitespace حفظ می‌شود و در بقیهٔ مسیرها نرمال‌سازی غیرمخرب اعمال می‌شود.
- محتوای استخراج‌شده هرگز system instruction قابل اعتماد نیست و باید در لایهٔ RAG fence شود.

## پردازش و chunking

- خواندن Blob، شروع ingestion و فهرست chunkها فقط پس از احراز هویت، عضویت فعال و مجوزهای `document:read`/`document:write` انجام می‌شود.
- تمام queryهای سند، version، job، event و chunk با `workspace_id` و شناسهٔ سند scope می‌شوند؛ UUID tenant دیگر دسترسی ایجاد نمی‌کند.
- claim ingestion با row lock روی سند و کلید idempotent محدود می‌شود؛ دو درخواست هم‌زمان نمی‌توانند یک نسخه را دوباره بنویسند، حتی اگر استراتژی متفاوت انتخاب شود.
- jobهای فعال قدیمی‌تر از دو دقیقه با کد امن `DOCUMENT_INGESTION_TIMEOUT` بازیابی می‌شوند؛ stage، persistence، completion و failure با `attempt` اجرای claim‌شده محدود می‌شوند.
- chunkهای قبلی همان version فقط پس از lock و در تراکنش جایگزین می‌شوند؛ شکست، سند/version/job را در وضعیت failed با کد امن ثبت می‌کند، مگر اینکه اجرا قبلاً توسط attempt تازه جایگزین شده باشد.
- metadata مبدأ، hash و token estimate از دادهٔ واقعی ساخته می‌شود؛ پروفایل embedding فقط در صورت وجود پروفایل فعال workspace ثبت می‌شود.
- chunk explorer هیچ credential، URL خصوصی Blob یا محتوای tenant دیگر را دریافت نمی‌کند.

## آپلود و ذخیره‌سازی خصوصی

- Blobها با `access: private` ساخته می‌شوند و token فقط در environment سرور قرار می‌گیرد.
- پیش از صدور token، احراز هویت، عضویت فعال، مجوز `document:write`، مالکیت upload و ارتباط workspace/project/Knowledge Base بررسی می‌شود.
- token به مسیر ساختگی از DB، MIME مجاز، حجم دقیق، مهلت حداکثر ۱۰ دقیقه و عدم overwrite محدود است.
- نهایی‌سازی فقط با pathname واقعی Blob مطابق جلسه انجام می‌شود؛ SHA-256 روی bytes خوانده‌شده در سرور محاسبه می‌شود.
- پیش از پاکسازی یک Blob، pathname واقعی آن دوباره بررسی می‌شود تا URL ارسالی client نتواند فایل مستانی را حذف کند.
- فایل نامعتبر یا تکراری best-effort پاک می‌شود و وضعیت upload به failed/expired ثبت می‌گردد.
- حذف سند soft-delete و audit را پیش از پاکسازی Blob ثبت می‌کند؛ شکست پاکسازی با metadata و audit قابل پیگیری است.
- دانلود فقط پس از بررسی `document:read` و scope کردن سند با workspace انجام می‌شود.

## موارد فازهای بعدی

این موارد هنوز در فاز چهار پیاده‌سازی نشده‌اند و نباید به‌عنوان قابلیت فعال advertise شوند:

- رمزنگاری credential provider
- CSP نهایی و structured logging متمرکز
- prompt injection defense در RAG
- Public API scope و rate limit اختصاصی
