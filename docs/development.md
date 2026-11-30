# Development

## ابزارها

- Node.js 22 یا جدیدتر و Corepack
- pnpm از `package.json`
- PostgreSQL 16 با extension نسخه‌دار `vector`
- Neon PostgreSQL برای Production
- Resend برای ایمیل تأیید و بازیابی گذرواژه
- `BLOB_READ_WRITE_TOKEN` از Vercel Blob برای آپلود واقعی؛ بدون آن UI خطای پیکربندی را نمایش می‌دهد

## راه‌اندازی

```bash
corepack pnpm install
cp .env.example .env.local
corepack pnpm db:migrate
corepack pnpm dev
```

برای PostgreSQL محلی، `DATABASE_DRIVER=postgres` تنظیم شود. در Production این متغیر حذف می‌شود تا driver سرورلس‌های Neon استفاده شود. هر دو مسیر از transaction پشتیبانی می‌کنند؛ driver قدیمی Neon HTTP به‌دلیل نبود transaction استفاده نمی‌شود.

## Migration

- فایل‌های `drizzle/` و `drizzle/meta/_journal.json` منبع حقیقت‌اند.
- migration اعمال‌شده ویرایش یا حذف نمی‌شود.
- تغییر schema با `corepack pnpm db:generate` و بررسی diff انجام می‌شود.
- اعمال migration با `corepack pnpm db:migrate` و اتصال مستقیم دیتابیس است.
- پیش از Production، backup و اجرای migration روی Neon branch آزمایشی الزامی است.
- migration مخرب نیاز به تأیید صریح و برنامهٔ rollback دارد.

## ساختار کد

- `modules/`: منطق دامنه، validation و Server Actionها
- `server/auth`: Better Auth، نشست و سیاست حساب فعال
- `server/authorization`: نقش‌ها و مجوزهای متمرکز workspace
- `server/repositories`: دسترسی tenant-aware با `workspace_id` در هر query
- `server/db`: client، schema و migration
- `server/storage`: adapter خصوصی Vercel Blob و بررسی metadata/signature/checksum
- `modules/documents`: validation، schema و orchestration اسناد
- `modules/documents/ingestion/parsers`: استخراجگرهای مستقل PDF/DOCX/TXT/MD/HTML/CSV/JSON/XML
- `modules/documents/ingestion/chunkers`: استراتژی‌های fixed/recursive/paragraph/heading-aware
- `components/`: رابط کاربری؛ بدون query مستقیم دیتابیس
- `i18n/dictionaries`: تمام رشته‌های کاربرپسند fa/en

## قراردادها

- TypeScript strict؛ `any` ممنوع است.
- validation ورودی با Zod در مرز سیستم انجام می‌شود.
- خطا normalize و به پیام امن تبدیل می‌شوند.
- stringهای UI فقط از dictionaries خوانده می‌شوند.
- رنگ، فاصله، radius و typography از design token می‌آیند.
- فایل آپلودی دادهٔ untrusted است؛ extension، MIME، حجم و signature در client و سرور بررسی می‌شوند.
- مسیر Blob فقط از جلسهٔ آپلود DB ساخته می‌شود؛ URL خام client هرگز به‌عنوان مسیر قابل اعتماد ذخیره نمی‌شود.
- parserها فقط bytes و extension را دریافت می‌کنند و به DB، auth یا Blob وابسته نیستند.
- متن خام همراه متن نرمال‌شده حفظ می‌شود؛ نرمال‌سازی نباید اطلاعات مبدأ را از بین ببرد.
- هر chunk باید `maxChars` را رعایت کند؛ overlap نیز در همین محدودیت قرار می‌گیرد.
- ingestion و chunk listing همیشه با membership، مجوز و workspace scope اجرا می‌شوند.
- claim ingestion با row lock سند، شناسهٔ idempotent برای document/version/strategy و بازیابی jobهای قدیمی‌تر از دو دقیقه انجام می‌شود؛ updateهای مرحله‌ای و persistence با attempt اجرای جاری محدود می‌شوند.
- هر قابلیت جدید تست، build و مستندات متناظر دارد.

## API پردازش اسناد

- `POST /api/documents/[documentId]/ingest?workspace=<uuid>` با body اختیاری `{ "strategy": "recursive" }` سند را استخراج و قطعه‌بندی می‌کند.
- استراتژی‌های مجاز: `fixed`، `recursive`، `paragraph` و `heading-aware`.
- `GET /api/documents/[documentId]/chunks?workspace=<uuid>&limit=50&offset=0` قطعه‌ها را با pagination واقعی برمی‌گرداند؛ حداکثر `limit` برابر ۱۰۰ است.
- پاسخ chunkها `private, no-store` است و اطلاعات job، سند و chunkها بدون افشای credential یا خطای داخلی برگردانده می‌شود.

## دستورهای روزمره

```bash
corepack pnpm dev
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm db:check
corepack pnpm test
corepack pnpm test:integration
corepack pnpm test:e2e
corepack pnpm build
```

`legacy/` باید از lint، type-check و build محصول فعال خارج بماند. قواعد کامل و ضدتخریب در `AGENTS.md` ثبت شده است.
