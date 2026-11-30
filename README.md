# Webiro AI Studio

> **وضعیت:** فاز چهار (پردازش اسناد و chunking) تکمیل و معتبرسازی شده است. دامنهٔ هدف `studio.webiro.ir` است، زبان پیش‌فرض فارسی و فونت فارسی وزیرمتن است. این نسخه هنوز روی دامنهٔ production مستقر نشده است.

پلتفرم مدیریت دانش و اجرای دستیارهای RAG چندمستأجری با تمرکز بر اسناد فارسی، پاسخ‌های مستند به منبع و جداسازی واقعی فضای کاری. مسیر مهاجرت و معیار پذیرش هر فاز در `tasks.md` ثبت شده است.

## قابلیت‌های فعال

- پوستهٔ Next.js App Router با TypeScript strict و pnpm
- فارسی/انگلیسی با RTL/LTR و تعویض زبان بدون از دست رفتن مسیر
- وزیرمتن و Inter با self-hosting در build
- theme روشن/تاریک/سیستم با ذخیرهٔ انتخاب
- ثبت‌نام، ورود، تأیید ایمیل، بازیابی گذرواژه و نشست HttpOnly با Better Auth
- رد نشست کاربران غیرفعال در همهٔ درخواست‌ها
- ساخت workspace، membership مالک، quota و audit log در یک تراکنش
- دعوت عضو با token هش‌شده، انقضای هفت‌روزه و بررسی ایمیل گیرنده
- مدیریت نقش و وضعیت اعضا با مرزهای owner/admin سمت سرور
- authorization متمرکز و repositoryهای tenant-aware برای project/document/conversation/API key
- API key با هش SHA-256 و نمایش کلید خام فقط در لحظهٔ ایجاد
- schema کامل ۳۲ جدول، pgvector و migration نسخه‌دار Drizzle
- Vercel Blob خصوصی با upload session، token محدود و آپلود مستقیم مرورگر
- اعتبارسنجی حجم، MIME، extension، signature و checksum سمت سرور
- تشخیص سند تکراری با advisory lock و نهایی‌سازی idempotent
- کتابخانهٔ واقعی project/Knowledge Base/سند با دانلود احرازشده و حذف نرم
- parser registry برای PDF، DOCX، TXT، Markdown، HTML، CSV، JSON و XML
- نرمال‌سازی غیرمخرب Unicode فارسی/عربی با حفظ متن خام و metadata صفحه/عنوان/منبع
- chunking ثابت، recursive، paragraph و heading-aware با token estimate و content hash
- job واقعی ingestion با idempotency، stage/event، retry attempt و ثبت audit
- chunk explorer با pagination، وضعیت واقعی سند و نمایش metadata هر قطعه
- بدون آمار ساختگی، دادهٔ mock یا پیام success صوری

سند پس از ingestion وضعیت «قطعه‌بندی‌شده» می‌گیرد؛ این وضعیت به معنی آمادهٔ جست‌وجو نیست. embedding، retrieval، RAG و Public API در فازهای بعدی به این پایه متصل می‌شوند.

## پشتهٔ فعال

| لایه | فناوری |
|---|---|
| Framework | Next.js 16 · React 19 · TypeScript |
| Runtime | Node.js |
| Styling | Tailwind CSS 4 · shadcn/ui · Base UI |
| Package manager | pnpm |
| Font | Vazirmatn · Inter |
| Auth | Better Auth + Drizzle adapter |
| Database | Neon PostgreSQL · pgvector · Drizzle ORM |
| Local database | PostgreSQL + `pg` |
| Email | Resend HTTP API |
| Unit/integration test | Vitest |
| E2E | Playwright |
| Storage | Vercel Blob خصوصی |
| Target orchestration | Vercel Workflows / Queues |

## اجرای محلی

نیازها: Node.js 22 یا جدیدتر، Corepack، PostgreSQL 16 با pgvector و دسترسی به Resend برای ارسال ایمیل واقعی.

```bash
corepack pnpm install
cp .env.example .env.local
```

مقادیر حداقلی `.env.local`:

```dotenv
APP_ENV=local
APP_URL=http://localhost:3000
PRODUCTION_APP_URL=https://studio.webiro.ir
AUTH_SECRET=<32-random-characters-or-more>
DATABASE_DRIVER=postgres
DATABASE_URL=postgresql://user:password@127.0.0.1:5432/webiro
DATABASE_URL_UNPOOLED=postgresql://user:password@127.0.0.1:5432/webiro
RESEND_API_KEY=<resend-key>
EMAIL_FROM=Webiro <no-reply@example.com>
BLOB_READ_WRITE_TOKEN=<vercel-blob-token>
```

سپس:

```bash
corepack pnpm db:migrate
corepack pnpm dev
```

- فارسی: `http://localhost:3000/fa`
- انگلیسی: `http://localhost:3000/en`
- ورود: `http://localhost:3000/fa/sign-in`
- workspace: `http://localhost:3000/fa/workspace`
- کتابخانهٔ دانش: `http://localhost:3000/fa/knowledge`
- سلامت سرویس: `http://localhost:3000/api/health`

بدون `BLOB_READ_WRITE_TOKEN` سایر بخش‌ها فعال‌اند، اما ایجاد جلسه آپلود با خطای صریح «ذخیره‌سازی فایل هنوز پیکربندی نشده است» رد می‌شود.

در Production مقدار `DATABASE_DRIVER` را حذف کنید تا driver سرورلس‌های Neon با پشتیبانی transaction استفاده شود. Secretها هرگز در Git ثبت نمی‌شوند.

## اعتبارسنجی

```bash
corepack pnpm format
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm db:check
corepack pnpm test
corepack pnpm build
```

تست integration به یک دیتابیس PostgreSQL موقت و migrate‌شده نیاز دارد:

```bash
TEST_DATABASE_URL='postgresql://user:password@127.0.0.1:5432/webiro_test' \
  corepack pnpm test:integration
```

تست E2E با همان دیتابیس آزمایشی:

```bash
TEST_DATABASE_URL='postgresql://user:password@127.0.0.1:5432/webiro_test' \
  PLAYWRIGHT_CHANNEL=chrome corepack pnpm test:e2e
```

اگر CDN پلی‌رایت در شبکهٔ شما مسدود بود و Google Chrome نصب است، `PLAYWRIGHT_CHANNEL=chrome` استفاده کنید.

## ساختار مخزن

```text
src/
  app/          # App Router، API و صفحات احراز هویت/workspace/دانش
  components/   # پوسته، dashboard و اجزای UI
  modules/      # منطق دامنه و Server Actionها
  server/       # auth، db، authorization و repositories
  lib/          # ابزارهای مشترک و auth client
  i18n/         # dictionaries و قرارداد locale
  proxy.ts      # تزریق locale در header درخواست
drizzle/       # migrationها و snapshot نسخه‌دار
tests/
  unit/
  integration/
  e2e/
docs/
legacy/         # آرشیو کد قبلی تا زمان cut-over
```

## آرشیو Legacy

کد قبلی Laravel/Vite/FastAPI/Docker بدون حذف قابلیت به `legacy/` منتقل شده است. این کد بخشی از build، lint یا type-check محصول فعال نیست و فقط برای مرجع مهاجرت حفظ می‌شود.

- `legacy/backend/`
- `legacy/frontend/`
- `legacy/processing/`
- `legacy/docker/`
- `legacy/scripts/`

## مستندات

- `AGENTS.md`: قواعد اجباری توسعه
- `tasks.md`: checklist فازها و گزارش اجرا
- `docs/ROADMAP.md`: ترتیب فازها، وابستگی‌ها و ریسک‌ها
- `docs/architecture.md`: معماری Vercel-first
- `docs/development.md`: راهنمای اجرا و migration
- `docs/security.md`: مدل امنیتی و مرزهای اعتماد
- `docs/testing.md`: قراردادهای تست و پوشش فازهای دو تا چهار
