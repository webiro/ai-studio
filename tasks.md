# tasks.md — بردای اجرایی Webiro AI Studio

وضعیت‌ها: `[ ]` باز · `[x]` انجام‌شده و معتبر · `[!]` مسدود با توضیح.

## قواعد اجرا

- دامنهٔ هدف: `studio.webiro.ir`
- زبان پیش‌فرض محصول: فارسی؛ زبان دوم: انگلیسی؛ راست‌به‌چپ پیش‌فرض.
- فونت فارسی: وزیرمتن؛ فونت انگلیسی: Inter؛ هر دو باید خودمیزبان شوند.
- معماری هدف: Next.js App Router + TypeScript + Node.js Runtime + Vercel + Neon PostgreSQL/pgvector + Vercel Blob.
- کار فازبه‌فاز انجام می‌شود؛ هر فاز باید تست، build، مستندات، کامیت Conventional Commit و پوش داشته باشد.
- هیچ گزینه‌ای فقط پس از موفقیت تست‌ها و build علامت «انجام‌شده» نمی‌خورد.
- کد قدیمی تا زمان cut-over حذف نمی‌شود و زیر مسیر `legacy/` حفظ خواهد شد.
- هیچ Secret واقعی در مخزن ثبت نمی‌شود.

## یافته‌های ممیزی — ۱۴۰۵/۰۹/۰۹

- ریپوی قبلی شامل Laravel 11، React 19/Vite، FastAPI، MySQL، Redis، Qdrant و Docker Compose است.
- ۳۹ endpoint در `/api/v1`، ۲۸ تست PHP و ۸ تست Python وجود دارد؛ وضعیت فعلی تست‌ها باید دوباره اجرا شود.
- مدل دسترسی فعلی project-scoped است و workspace/membership واقعی ندارد.
- فایل‌ها روی دیسک محلی و صف‌ها روی Redis اجرا می‌شوند؛ این مدل با Vercel سازگار نیست.
- جریان چت در نوبت دوم، دانلود احرازشده، evaluation و بخشی از import/export نقص دارند.
- i18n فارسی/انگلیسی، RTL/LTR، theme و طراحی اولیه قابل انتقال است.
- قابلیت‌های قابل حفظ: مدل دامنه، نرمال‌سازی فارسی، chunking، fence ضد prompt injection، citations، retrieval evaluation و export manifest.

## فاز صفر — ممیزی و معماری

- [x] ممیزی کامل کد، دیتابیس، AI، پردازش اسناد، Docker، تست‌ها و مستندات
- [x] به‌روزرسانی `AGENTS.md` با معماری هدف، دامنه، زبان، فونت و قواعد commit/push
- [x] بازنویسی `tasks.md` به‌عنوان checklist مرکزی فازهای مهاجرت
- [x] به‌روزرسانی `docs/architecture.md` با معماری Vercel-first
- [x] ایجاد `docs/ROADMAP.md` با وابستگی‌ها، ریسک‌ها و معیار خروج هر فاز
- [x] به‌روزرسانی `.env.example` برای Neon، Blob، Auth، Encryption و دامنهٔ production
- [x] اعتبارسنجی `git diff --check` و ثبت گزارش فاز
- [x] کامیت و پوش فاز صفر

## فاز یک — پایه محصول

- [x] انتقال کد قدیمی به `legacy/` با حفظ تاریخچه و بدون حذف قابلیت
- [x] راه‌اندازی Next.js App Router، React، TypeScript strict و pnpm
- [x] پیکربندی Tailwind و shadcn/ui با توکن‌های متمرکز
- [x] تعریف palette سرمه‌ای/نیلی/فیروزه‌ای مطابق بریف
- [x] افزودن خودمیزبان وزیرمتن و Inter با fallback صحیح
- [x] پیاده‌سازی i18n کامل fa/en و RTL/LTR بدون رشته‌های hardcoded
- [x] پیاده‌سازی theme روشن/تاریک/system با ذخیرهٔ انتخاب
- [x] ساخت layout واکنش‌گرا، navigation، accessibility و focus management
- [x] پیکربندی lint، format، Vitest و Playwright
- [x] تست واحد، build و بررسی مرورگر مسیرهای اصلی
- [x] کامیت و پوش فاز یک

### گزارش فاز یک — ۲۰۲۵/۰۹/۰۹

- پوستهٔ Next.js با مسیرهای `/fa`، `/en` و `/api/health` ساخته شد.
- کد قدیمی بدون حذف قابلیت به `legacy/` منتقل و از lint/type-check/build فعال خارج شد.
- وزیرمتن و Inter در build خودمیزبان شدند؛ تغییر زبان و `lang/dir` در client navigation نیز آزمایش شد.
- theme روشن/تاریک/سیستم، رفتار ویژهٔ RTL/LTR، منوی موبایل و سلامت واقعی سرویس فعال شد.
- `format:check`، `lint`، `typecheck`، ۶ تست واحد، `build` و ۳ تست Playwright موفق بودند.
- رابط در عرض ۱۴۴۰ و ۳۹۰ پیکسل بررسی شد؛ horizontal overflow یا خطای console دیده نشد.
- به‌دلیل مسدود بودن CDN پلی‌رایت در این شبکه، E2E نهایی با `PLAYWRIGHT_CHANNEL=chrome` روی Google Chrome نصب‌شده اجرا شد.

## فاز دو — دیتابیس و احراز هویت

- [x] پیکربندی Neon PostgreSQL و Drizzle ORM
- [x] فعال‌سازی pgvector و طراحی embedding profile با dimension validation
- [x] ایجاد schema کامل identity/workspace/project/knowledge/AI/runtime/API/usage/audit
- [x] migration نسخه‌دار و قابل تکرار
- [x] پیاده‌سازی authentication با email/password، verification، reset و session امن
- [x] مدیریت workspace، member، invitation و نقش‌ها
- [x] لایهٔ متمرکز authorization و repositoryهای tenant-aware
- [x] تست‌های cross-tenant برای project/document/conversation/API key
- [x] اجرای migration، تست، build و مستندسازی
- [x] کامیت و پوش فاز دو

### گزارش فاز دو — ۲۰۲۶/۱۱/۳۰ (۱۴۰۵/۰۹/۰۹)

- driver سرورلس Neon با پشتیبانی transaction و driver محلی PostgreSQL برای توسعه و تست فعال شد.
- schema اولیه با ۳۱ جدول، pgvector و قید تطابق dimension embedding در یک دیتابیس کاملاً خام migrate و تأیید شد.
- Better Auth با ثبت‌نام، تأیید ایمیل، بازیابی گذرواژه، نشست HttpOnly و رد نشست کاربران غیرفعال پیاده‌سازی شد.
- workspace، membership، invitation، quota و audit log با تراکنش واقعی، token هش‌شده و مرزهای نقش owner/admin مدیریت می‌شوند.
- authorization متمرکز و repositoryهای tenant-aware برای project/document/conversation/API key فعال شد؛ دسترسی cross-tenant حتی با دانستن UUID رد می‌شود.
- `format:check`، `lint`، `typecheck`، ۲۵ تست واحد، ۷ تست integration روی PostgreSQL واقعی، ۵ تست Playwright و build Production موفق بودند.
- migration از دیتابیس خام نیز جداگانه اجرا شد و خروجی ۳۱ جدول و pgvector نسخهٔ ۰٫۸٫۷ تأیید شد.
- هیچ Secret واقعی، دادهٔ mock production یا ادعای استقرار روی دامنه ثبت نشد؛ استقرار production در فاز دوازده انجام می‌شود.
- انتشار فاز دو با کامیت `cb49d4b` و پوش موفق روی `origin/main` ثبت شد.

## فاز سه — ذخیره‌سازی و مدیریت اسناد

- [x] پیکربندی Vercel Blob خصوصی
- [x] صدور upload token فقط پس از احراز هویت و بررسی workspace/KB
- [x] آپلود مستقیم با progress و خطا
- [x] اعتبارسنجی حجم، MIME، extension و file signature
- [x] نام‌گذاری امن، checksum و تشخیص تکراری
- [x] کتابخانهٔ اسناد، جزئیات، وضعیت پردازش و حذف امن
- [x] تست دسترسی غیرمجاز، فایل نامعتبر و duplicate
- [x] اجرای تست، build و مستندسازی
- [x] کامیت و پوش فاز سه

### گزارش فاز سه — ۲۰۲۶/۱۱/۳۰ (۱۴۰۵/۰۹/۰۹)

- migration فاز سه جدول `document_uploads` را با مسیر یکتا، وضعیت، انقضا، failure code و indexهای tenant اضافه کرد؛ schema اکنون ۳۲ جدول دارد.
- آپلود مستقیم مرورگر به Vercel Blob خصوصی با جلسهٔ DB، token محدود به مسیر/MIME/حجم/مهلت و callback نهایی‌سازی سمت سرور پیاده‌سازی شد.
- اعتبارسنجی نام، extension، MIME، حجم، UTF-8 و signature فایل‌های PDF/DOCX/TXT/MD/HTML/CSV/JSON/XML فعال شد؛ SHA-256 فقط از bytes واقعی Blob محاسبه می‌شود.
- تشخیص تکراری با advisory lock، تکمیل idempotent، پاکسازی فایل نامعتبر و جلوگیری از حذف Blob مستانی با URL جعلی پیاده‌سازی و تست شد.
- برخوردهای هم‌زمان slug پروژه و نام Knowledge Base به خطاهای پایدار تبدیل شدند؛ حذف سند ابتدا soft-delete و audit را ثبت می‌کند و شکست پاکسازی Blob قابل پیگیری است.
- کتابخانهٔ دانش با ساخت project/Knowledge Base، انتخاب workspace، progress آپلود، فهرست واقعی اسناد، دانلود احرازشده، حذف تأییدشده و پیام‌های fa/en فعال شد.
- `format:check`، `lint`، `typecheck`، ۵۰ تست واحد، ۲۵ تست integration روی PostgreSQL واقعی، ۸ تست Playwright با Chrome، `db:check` و build Production موفق بودند.
- رابط در فارسی/انگلیسی، RTL/LTR، تم تاریک و عرض موبایل ۳۹۰ پیکسل بررسی شد؛ fixtureهای موقت مرورگر از دیتابیس آزمایشی پاک شدند.
- آپلود واقعی با token production در این فاز انجام نشد؛ رفتار adapter با Blob mock کنترل‌شده و خطای «پیکربندی نشده» پوشش داده شد و smoke test زندهٔ Blob در فاز دوازده الزامی است.
- هیچ Secret واقعی یا ادعای استقرار روی `studio.webiro.ir` ثبت نشد.
- انتشار فاز سه با کامیت `0828900` و پوش موفق روی `origin/main` ثبت شد.

## فاز چهار — ingestion و chunking

- [x] parser registry مستقل از orchestration
- [x] استخراج PDF، DOCX، TXT، Markdown، HTML، CSV، JSON و XML
- [x] حفظ page/heading/source metadata و یکپارچگی Unicode فارسی/عربی
- [x] نرمال‌سازی غیرمخرب و استخراج metadata
- [x] chunking ثابت، recursive، paragraph و heading-aware
- [x] ذخیرهٔ chunk index، token estimate، content hash و embedding profile
- [x] chunk explorer و نمایش وضعیت واقعی
- [x] تست unit برای parser/normalizer/chunker و تست integration
- [x] اجرای تست، build و مستندسازی
- [x] کامیت و پوش فاز چهار

### گزارش فاز چهار — ۲۰۲۶/۱۱/۳۰ (۱۴۰۵/۰۹/۰۹)

- registry مستقل و هشت استخراج‌گر PDF، DOCX، TXT، Markdown، HTML، CSV، JSON و XML با محدودسازی صفحه، عمق ساختار، تعداد بلوک/ردیف/ستون و اندازهٔ بایگانی پیاده‌سازی شد.
- نرمال‌سازی Unicode فارسی/عربی غیرمخرب، حفظ فاصلهٔ بلوک‌های preformatted و چهار استراتژی chunking ثابت، recursive، paragraph و heading-aware با metadata منبع، صفحه، عنوان و token estimate فعال شد.
- migration فاز چهار ارتباط chunk با embedding profile، index مربوطه و قید مثبت‌بودن token count را اضافه کرد؛ chunkهای حذف‌شده از snapshot پروفایل فعال استفاده می‌کنند.
- سرویس ingestion با scope کامل workspace، قفل ردیف سند، idempotency، بازیابی job قدیمی، attempt fencing، stage/event/audit و خطاهای امن فارسی/انگلیسی پیاده‌سازی و با PostgreSQL واقعی تست شد.
- APIهای شروع پردازش و فهرست صفحه‌بندی‌شدهٔ chunkها به‌همراه chunk explorer راست‌به‌چپ/چپ‌به‌راست با وضعیت واقعی، loading/empty/error و نمایش metadata فعال شدند.
- `format:check`، `lint`، `typecheck`، ۷۴ تست واحد، ۳۴ تست integration روی PostgreSQL واقعی، `db:check`، ۹ تست Playwright با Chrome و build Production موفق بودند.
- تست‌های regression برای هم‌زمانی بین استراتژی‌ها، بازیابی job معوق، جلوگیری از بازنویسی اجرای قدیمی، محدودیت parser و حفظ whitespace داخلی preformatted اضافه شدند.
- embedding، vector search و OCR هنوز اجرا نشده‌اند و در فازهای بعدی قرار دارند؛ هیچ Secret واقعی، دادهٔ mock production یا ادعای استقرار روی `studio.webiro.ir` ثبت نشد.
- انتشار فاز چهار با کامیت `e1d0b49` و پوش موفق روی `origin/main` ثبت شد.

## فاز پنج — embedding و vector search

- [ ] قراردادهای provider-independent برای Embedding/LLM/Reranking/OCR
- [ ] adapter OpenAI-compatible و حداقل یک provider بومی در صورت پشتیبانی رسمی
- [ ] batch، retry، backoff، rate-limit و token usage
- [ ] اعتبارسنجی dimension و نسخهٔ embedding
- [ ] ذخیرهٔ vector در pgvector با ایزوله‌سازی workspace/KB/project/document
- [ ] similarity search، PostgreSQL FTS و hybrid retrieval با RRF
- [ ] فیلتر metadata، Top-K و similarity threshold
- [ ] retrieval explorer و تست کیفیت/تأخیر
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز پنج

## فاز شش — پردازش پس‌زمینهٔ ماندگار

- [ ] قرارداد WorkflowAdapter/QueueAdapter/JobRepository/JobScheduler
- [ ] ادغام Vercel Workflows و Queues در صورت دسترسی
- [ ] job persistence، stage، event history و status polling
- [ ] idempotency، retry policy، cancellation و failed-job tracking
- [ ] محدودسازی concurrency و پردازش batchهای محدود
- [ ] جایگزین مستند در صورت نبودن قابلیت Vercel
- [ ] تست state transition، retry و idempotency
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز شش

## فاز هفت — مدیریت AI Provider

- [ ] UI مدیریت provider و model
- [ ] رمزنگاری credential با AES-256-GCM و key version
- [ ] تست اتصال واقعی و مدیریت وضعیت provider
- [ ] adapterهای LLM با streaming و error normalization
- [ ] ثبت token usage و latency
- [ ] تست mock HTTP و تست نشت credential
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز هفت

## فاز هشت — Assistant و RAG Runtime

- [ ] CRUD assistant و اتصال چند Knowledge Base
- [ ] prompt editor و تنظیمات retrieval/model/context/citation
- [ ] pipeline مستقل RAG: normalization → embedding → retrieval → rerank → context → generation
- [ ] streaming با auth/authorization پیش از generation
- [ ] citation از منابع واقعی و رفتار صادقانه در نبود اطلاعات
- [ ] ذخیرهٔ مطمئن conversation و مدیریت disconnect
- [ ] ثبت usage و audit
- [ ] تست prompt injection، persistence و streaming
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز هشت

## فاز نه — Playground و Evaluation

- [ ] Playground چت با streaming، citation و source inspector
- [ ] کنترل provider/model/temperature/Top-K/threshold/KB/prompt
- [ ] پاک‌سازی conversation و نمایش خطا/usage/latency
- [ ] retrieval explorer و مقایسهٔ استراتژی‌ها
- [ ] dataset، test case، source coverage و history
- [ ] تست E2E با provider mock
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز نه

## فاز ده — Public API و آماده‌سازی SaaS

- [ ] API نسخه‌دار `/api/v1`
- [ ] API key هش‌شده، scope، revocation، last-used و rate limit
- [ ] endpointهای workspace/project/KB/document/assistant/conversation/chat/retrieval/usage
- [ ] usage accounting، quota و مرزهای billing-ready
- [ ] audit log و OpenAPI
- [ ] تست authentication، scope، rate limit و cross-tenant
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز ده

## فاز یازده — Import/Export و قابلیت اعتماد

- [ ] export نسخه‌دار با manifest و checksum و بدون credential
- [ ] import با اعتبارسنجی پیش از تغییر DB و rollback
- [ ] مستندسازی داده‌های portable و وابسته به storage
- [ ] error handling متمرکز، structured logging و secret redaction
- [ ] security suite، E2E و performance test
- [ ] اجرای تست، build و مستندسازی
- [ ] کامیت و پوش فاز یازده

## فاز دوازده — استقرار production

- [ ] تنظیم environmentهای Development/Preview/Production
- [ ] تنظیم Neon production و migration امن
- [ ] تنظیم Blob، provider secrets، Workflows و Queues
- [ ] اتصال GitHub به Vercel و پیش‌نمایش
- [ ] اتصال دامنهٔ `studio.webiro.ir`
- [ ] بررسی API، upload، processing، retrieval، streaming و monitoring
- [ ] تست production و ثبت runbook
- [ ] کامیت و پوش نهایی و گزارش استقرار
