# AGENTS.md — Webiro AI Studio

این فایل نخستین منبع دستور برای عامل‌ها و توسعه‌دهندگان این مخزن است. پیش از هر تغییر، این فایل و `tasks.md` را بخوانید.

## ۱. هدف محصول

Webiro AI Studio یک پلتفرم واقعی و تولیدپسند برای مدیریت دانش، پردازش اسناد، ساخت embedding، retrieval و اجرای دستیارهای RAG است. محصول ابتدا برای استفادهٔ شخصی و سپس به‌صورت Multi-Tenant SaaS طراحی می‌شود.

- دامنهٔ production: `studio.webiro.ir`
- زبان پیش‌فرض: فارسی
- زبان دوم: انگلیسی
- جهت پیش‌فرض: RTL
- فونت فارسی: وزیرمتن
- فونت انگلیسی: Inter
- فونت‌ها باید self-host شوند و وابستگی runtime به CDN نداشته باشند.

## ۲. معماری هدف

- Next.js App Router + React + TypeScript strict
- Node.js Runtime برای عملیات دیتابیس و AI
- pnpm
- Tailwind CSS + shadcn/ui
- Drizzle ORM + Neon PostgreSQL + pgvector
- Vercel Blob با دسترسی خصوصی
- Vercel Workflows برای پردازش ماندگار
- Vercel Queues در صورت دسترسی و سازگاری
- Zod برای validation
- Vitest برای unit/integration و Playwright برای E2E

معماری باید Serverless-first باشد. هیچ بخشی از معماری هدف نباید به VPS، Docker، Redis خودمیزبان، Qdrant خودمیزبان، Python backend یا worker دائمی وابسته باشد.

## ۳. وضعیت مهاجرت

کد موجود Laravel/Vite/FastAPI/Docker ارزشمند است، اما معماری production هدف نیست. تا زمان cut-over کامل، کد قدیمی حذف نمی‌شود و به `legacy/` منتقل می‌شود. قابلیت‌های قابل انتقال شامل مدل دامنه، نرمال‌سازی فارسی، chunking، fence ضد prompt injection، citations، retrieval evaluation و export manifest هستند.

هیچ قابلیت قدیمی بدون دلیل مستند و برنامهٔ جایگزین حذف نشود.

## ۴. ساختار مخزن

```text
src/
  app/
  components/
  modules/
  server/
  lib/
  i18n/
  hooks/
  types/
tests/
  unit/
  integration/
  security/
  e2e/
docs/
legacy/       # کد قبلی تا پایان مهاجرت
```

فقط پوشه‌هایی ایجاد شوند که کد واقعی دارند. abstraction بدون نیاز محصول ممنوع است.

## ۵. قواعد کد

- TypeScript strict؛ استفاده از `any` ممنوع است.
- منطق دامنه در `modules/` یا `server/services/` باشد، نه در UI.
- هیچ query مستقیم دیتابیس در component نباشد.
- وابستگی به vendor فقط در adapter/service edge مجاز است.
- قرارداد providerها مستقل از SDK و vendor باشد.
- validation ورودی در مرز سیستم با Zod انجام شود.
- خطاها normalize شوند و پیام امن به کاربر نمایش داده شود.
- stringهای کاربرپسند فقط از dictionaries آیینترنشنال خوانده شوند؛ hardcode ممنوع است.
- رنگ، فاصله، radius و typography فقط از design token بیایند.
- برای ویژگی جدید تست، build و مستندات متناظر اجباری است.

## ۶. امنیت و Multi-Tenancy

- هر رکورد tenant-owned باید `workspace_id` صریح داشته باشد.
- membership و نقش باید سمت سرور بررسی شود.
- هر query tenant-aware باید workspace را scope کند.
- UUID رکورد دیگران نباید دسترسی ایجاد کند.
- credentialها با AES-256-GCM و key version ذخیره شوند.
- API keyها فقط هش‌شده ذخیره شوند.
- فایل آپلودی untrusted است؛ MIME، extension، حجم و signature بررسی شود.
- محتوای اسناد هرگز به‌عنوان system instruction قابل اعتماد نیست.
- prompt retrieval باید در برابر document prompt injection مقاوم باشد.
- Secretها لاگ نشوند و به client ارسال نشوند.
- همهٔ مسیرهای حساس rate-limit و audit شوند.

## ۷. قواعد UI/UX

- طراحی مینیمال، حرفه‌ای، فنی و واکنش‌گرا.
- فارسی و انگلیسی از نظر چیدمان، فرم، جدول، منو و aria آزمایش شوند.
- focus visible، keyboard navigation، contrast و reduced motion رعایت شوند.
- دکمه‌های icon-only باید label دسترس‌پذیر داشته باشند.
- loading، empty و error state برای هر قابلیت واقعی طراحی شود.
- آمار production فقط از دیتابیس؛ mock و آمار ساختگی ممنوع است.
- دکمهٔ غیرفعالی یا success صوری وجود نداشته باشد.

## ۸. تست و Definition of Done

هر قابلیت فقط زمانی کامل است که:

- backend و authorization واقعی کار کند،
- validation و error handling داشته باشد،
- تست مرتبط موفق باشد،
- `pnpm build` موفق باشد،
- loading/empty/error state وجود داشته باشد،
- مستندات به‌روز شده باشد،
- مشکل امنیتی بحرانی باقی نمانده باشد.

تست Providerها با mock HTTP اجرا شوند تا هزینهٔ ناخواسته ایجاد نشود.

## ۹. منابع و محیط توسعه

- دستگاه اصلی: MacBook Air M1 با ۸GB RAM.
- عملیات سنگین local، build هم‌زمان بیش از حد یا دانلود مدل خودکار ممنوع است.
- از external AI APIs استفاده شود؛ local LLM inference خارج از اسکوپ است.
- اجرای تست‌های سنگین باید محدود و مرحله‌ای باشد.
- دستورهای استاندارد: `corepack pnpm dev`، `corepack pnpm lint`، `corepack pnpm typecheck`، `corepack pnpm test`، `corepack pnpm build` و `corepack pnpm test:e2e`.
- پوشهٔ `legacy/` باید از lint، type-check و build محصول فعال خارج بماند.
- locale با `src/proxy.ts` در header `x-webiro-locale` تزریق می‌شود؛ root layout و shell باید روی client navigation نیز `lang/dir` را همگام نگه دارند.

## ۱۰. Git و گردش کار

- فازبه‌فاز پیش بروید؛ هر فاز یک تغییر منطقی مستقل.
- commitها Conventional Commit باشند: `feat:`، `fix:`، `test:`، `docs:`، `chore:`.
- پیش از commit، diff و status را بررسی و secret/temp را حذف کنید.
- پس از موفقیت تست/build و مستندسازی، commit ایجاد و روی remote پوش کنید.
- `tasks.md` فقط پس از موفقیت معیار پذیرش به‌روز شود.
- push فقط با درخواست یا مجوز صریح کاربر انجام شود؛ مجوز فعلی برای push انتهای هر فاز صادر شده است.

## ۱۱. ضدتخریب

- پیش از حذف یا جابه‌جایی ساختار، `git status` را بررسی کنید.
- تغییر داده یا migration مخرب بدون تأیید صریح انجام نشود.
- فایل یا شاخهٔ ناآشنا را حذف نکنید.
- در صورت ابهام، تغییر را قابل بازگشت نگه دارید یا stash با tag یکتا انجام دهید.
- تاریخچه و کار قبلی حفظ شود.
