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

- Drizzle با پارامترهای bound و schema نسخه‌دار استفاده می‌کود.
- driver سرورلس‌های Neon transaction پشتیبانی می‌کند؛ Neon HTTP استفاده نمی‌شود.
- تا زمان پیاده‌سازی فاز هفت، credential واقعی provider در محصول فعال ذخیره نمی‌شود.
- AES-256-GCM با key version الزامی است؛ الگوریتم رمزنگاری یا hashing دستی ممنوع است.
- Secret واقعی در Git، client bundle، log یا پیام خطا ثبت نمی‌شود.

## ورودی و محتوا

- ورودی‌های workspace و عضو با Zod اعتبارسنجی می‌شوند.
- خطاهای دیتابیس و provider به کدهای امن و بدون جزئیات حساس normalize می‌شوند.
- اسناد آپلودی در فازهای بعدی untrusted هستند؛ MIME، extension، حجم و signature باید بررسی شود.
- محتوای اسناد هرگز system instruction قابل اعتماد نیست و باید در لایهٔ RAG fence شود.

## موارد فازهای بعدی

این موارد هنوز در فاز دو پیاده‌سازی نشده‌اند و نباید به‌عنوان قابلیت فعال advertise شوند:

- رمزنگاری credential provider
- Vercel Blob خصوصی و upload token
- CSP نهایی و structured logging متمرکز
- prompt injection defense در RAG
- Public API scope و rate limit اختصاصی
