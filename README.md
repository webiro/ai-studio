# Webiro AI Studio

> **وضعیت:** فاز یک (پایهٔ محصول Next.js) تکمیل شده است. دامنهٔ هدف `studio.webiro.ir` است، زبان پیش‌فرض فارسی و فونت فارسی وزیرمتن است. این نسخه هنوز روی دامنهٔ production مستقر نشده است.

پلتفرم مدیریت دانش و اجرای دستیارهای RAG چندمستأجری با تمرکز بر اسناد فارسی، پاسخ‌های مستند به منبع و جداسازی واقعی فضای کاری. مسیر مهاجرت و معیار پذیرش هر فاز در `tasks.md` ثبت شده است.

## وضعیت فعلی

- پوستهٔ واقعی Next.js App Router با TypeScript strict و pnpm
- فارسی/انگلیسی با RTL/LTR و تعویض زبان بدون از دست رفتن مسیر
- وزیرمتن و Inter با self-hosting در build
- theme روشن/تاریک/سیستم با ذخیرهٔ انتخاب
- design tokenهای سرمه‌ای/نیلی/فیروزه‌ای و shadcn/ui
- layout واکنش‌گرا با sidebar دسکتاپ و Sheet موبایل
- سلامت واقعی سرویس از `/api/health`
- بدون آمار ساختگی، دادهٔ mock یا پیام success صوری

ماژول‌های دیتابیس، احراز هویت، اسناد، embedding و RAG در فازهای بعدی به این پوسته متصل می‌شوند.

## پشتهٔ فعال

| لایه | فناوری |
|---|---|
| Framework | Next.js 16 · React 19 · TypeScript |
| Runtime | Node.js |
| Styling | Tailwind CSS 4 · shadcn/ui · Base UI |
| Package manager | pnpm |
| Font | Vazirmatn · Inter |
| Unit test | Vitest |
| E2E | Playwright |
| Target data | Neon PostgreSQL · pgvector |
| Target storage | Vercel Blob خصوصی |
| Target orchestration | Vercel Workflows / Queues |

## اجرای محلی

نیازها: Node.js 20.9 یا جدیدتر و Corepack.

```bash
corepack pnpm install
corepack pnpm dev
```

- فارسی: `http://localhost:3000/fa`
- انگلیسی: `http://localhost:3000/en`
- سلامت سرویس: `http://localhost:3000/api/health`

فایل `.env` را از `.env.example` بسازید. در فاز یک هیچ secret خارجی برای اجرای پوسته لازم نیست.

## اعتبارسنجی

```bash
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm test
corepack pnpm build
corepack pnpm exec playwright install chromium
corepack pnpm test:e2e
```

اگر CDN پلی‌رایت در شبکهٔ شما مسدود بود و Google Chrome نصب است:

```bash
PLAYWRIGHT_CHANNEL=chrome corepack pnpm test:e2e
```

## ساختار مخزن

```text
src/
  app/          # App Router، API و استایل‌های سراسری
  components/   # پوسته، dashboard و اجزای UI
  i18n/         # dictionaries و قرارداد locale
  lib/          # ابزارهای مشترک
  proxy.ts      # تزریق locale در header درخواست
tests/
  unit/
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
- `docs/architecture.md`: معماری هدف Vercel-first
