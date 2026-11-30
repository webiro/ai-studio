# معماری Webiro AI Studio

## وضعیت فعلی و جهت مهاجرت

ریپو شامل یک محصول فعال Next.js در `src/` و آرشیو کد قبلی Laravel/Vite/FastAPI در `legacy/` است. محصول فعال روی `studio.webiro.ir` با Vercel، Neon و providerهای خارجی AI اجرا می‌شود؛ کد قدیمی تا پایان cut-over حفظ می‌شود.

## تصمیمات اصلی

| موضوع | تصمیم |
|---|---|
| Runtime | Next.js App Router + Node.js Runtime |
| زبان | TypeScript strict |
| دیتابیس | Neon PostgreSQL |
| Vector | pgvector در همان PostgreSQL |
| ORM | Drizzle ORM |
| Storage | Vercel Blob خصوصی |
| پردازش اسناد | Vercel Workflows با مراحل محدود و قابل retry |
| صف | Vercel Queues در صورت دسترسی؛ در غیر این صورت adapter جایگزین مستند |
| UI | React + Tailwind + shadcn/ui |
| AI | adapterهای provider-independent؛ SDK فقط در لبهٔ مجاز |
| احراز هویت | Better Auth با Drizzle adapter، تأیید ایمیل و نشست HttpOnly |
| زبان محصول | فارسی پیش‌فرض، انگلیسی دوم |
| Typography | وزیرمتن و Inter، self-hosted |
| استقرار | Vercel + GitHub integration |

## مرزهای ماژولار

```text
Browser
  └─ Next.js UI
       ├─ Server Components / Route Handlers / Server Actions
       ├─ Auth + Workspace Authorization
       ├─ Domain Modules
       │    ├─ Workspaces / Projects
       │    ├─ Knowledge Bases / Documents
       │    ├─ Ingestion / Chunking
       │    ├─ Embeddings / Retrieval
       │    ├─ Providers / Assistants / Conversations
       │    └─ API Keys / Usage / Audit
       ├─ Repositories (tenant-scoped)
       ├─ Drizzle ORM
       └─ Adapters
            ├─ Neon PostgreSQL + pgvector
            ├─ Vercel Blob
            ├─ Workflows / Queues
            └─ External AI / OCR / Reranking providers
```

Business logic نباید مستقیماً به Vercel، Neon یا یک vendor AI وابسته باشد. وابستگی vendor فقط در adapterها مجاز است.

## مدل tenant

سلسله‌مراتب داده:

```text
User
  └─ Workspace Membership
       └─ Workspace
            ├─ Projects
            │    ├─ Knowledge Bases
            │    │    ├─ Documents
            │    │    └─ Chunks / Embeddings
            │    ├─ Assistants
            │    ├─ Conversations
            │    └─ API Keys
            ├─ Provider Credentials
            ├─ Usage Records
            └─ Audit Logs
```

هر entity مالکیت‌دار باید `workspace_id` صریح داشته باشد. Membership و نقش سمت سرور بررسی می‌شود و تمام queryهای tenant-aware با workspace scope اجرا می‌شوند. دانستن UUID یک رکورد نباید دسترسی ایجاد کند.

## وضعیت فاز دو

- Better Auth با email/password، verification، reset و veto کاربر غیرفعال فعال است.
- workspace، membership، invitation، quota و audit log با تراکنش‌های واقعی مدیریت می‌شوند.
- invitation token و API key فقط به‌صورت SHA-256 هش ذخیره می‌شوند.
- repositoryهای tenant-aware برای project، document، conversation و API key پیاده‌سازی شده‌اند.
- schema اولیه شامل ۳۱ جدول و pgvector است؛ migration از `drizzle/` اجرا می‌شود.
- driver Neon سرورلس transaction پشتیبانی می‌کند؛ driver HTTP قدیمی استفاده نمی‌شود.

## وضعیت فاز سه

- `document_uploads` جلسهٔ آپلود پیش از صدور token ذخیره می‌کند؛ workspace، project، Knowledge Base، کاربر، مسیر، MIME، حجم و انقضا در DB ماندگارند.
- مرورگر با `@vercel/blob/client` فایل را مستقیماً در Blob خصوصی بارگذاری می‌کند؛ token فقط پس از احراز هویت، مجوز `document:write` و تطبیق مالکیت صادر می‌شود.
- نهایی‌سازی سمت سرور metadata واقعی Blob، اندازه، MIME، signature و SHA-256 را بررسی می‌کند و فایل نامعتبر را پاک می‌کند.
- تشخیص تکراری per workspace/Knowledge Base با `pg_advisory_xact_lock` انجام می‌شود؛ تکمیل مجدد همان upload idempotent است.
- حذف سند ابتدا soft-delete و audit را در دیتابیس ثبت می‌کند، سپس Blobها را پاک می‌کند؛ شکست پاکسازی با `blobCleanupPending` و audit قابل پیگیری است.
- UI فارسی/انگلیسی کتابخانهٔ دانش، ساخت project/Knowledge Base، progress آپلود، فهرست اسناد، دانلود احرازشده و حذف تأییدشده فعال است.
- schema اکنون ۳۲ جدول دارد؛ ingestion، chunking، embedding و jobهای پردازش در فازهای بعدی فعال می‌شوند.

## جریان ingestion

وضعیت فعال فاز سه:

```text
Upload مجاز
  → Upload session + token محدود
  → Blob خصوصی
  → Server validation + SHA-256
  → Document + Version
```

ادامهٔ مسیر هدف در فازهای بعدی:

```text
Document + Version
  → Job
  → Extraction
  → Normalization
  → Language/Metadata
  → Chunking
  → Embedding batch
  → pgvector persistence
  → Validation
  → Ready
```

هر مرحله input، output، status، duration و error ماندگار دارد. Jobها idempotent و قابل retry هستند. پردازش باید batchهای محدود داشته باشد و در یک request طولانی صدها فایل را پردازش نکند.

## مدل embedding و retrieval

- هر embedding profile شامل provider، model، version و dimension است.
- vectorهای ناسازگار نباید در یک ستون/پروفایل مخلوط شوند.
- re-indexing generation جدید ایجاد می‌کند و فقط پس از موفقیت active می‌شود.
- retrieval باید workspace، project، Knowledge Base و document را فیلتر کند.
- روش‌ها: vector similarity، PostgreSQL full-text و hybrid با Reciprocal Rank Fusion.
- امتیاز شباهت به معنی confidence واقعی پاسخ نیست.

## جریان RAG

```text
Question
  → Auth
  → Workspace Authorization
  → Assistant Configuration
  → Query Normalization
  → Query Embedding
  → Retrieval
  → Optional Reranking
  → Context + Prompt Assembly
  → Streaming Generation
  → Source Attribution
  → Usage + Conversation Persistence
```

محتوای اسناد دادهٔ untrusted است و باید از system instruction جداسازی شود. citation فقط از chunkهای واقعاً retrieved تولید می‌شود. در نبود منبع کافی، دستیار باید نبود اطلاعات را شفاف اعلام کند.

## امنیت

- session امن با HttpOnly cookie
- authorization متمرکز و tenant-aware repositories
- validation ورودی با Zod
- رمزنگاری credential با AES-256-GCM و key version
- هش‌کردن API key
- بررسی حجم، MIME، extension و signature فایل
- CSP، rate limiting، audit و secret redaction
- prompt injection defense در لایهٔ RAG
- خطاهای امن و بدون افشای جزئیات داخلی

## استقرار

- GitHub → Vercel CI/CD
- environmentهای Development، Preview و Production
- Neon database branch/database جدا برای preview در صورت امکان
- Secretها فقط در Vercel Environment Variables
- migrationهای نسخه‌دار و غیرمخرب
- دامنهٔ production: `studio.webiro.ir`
- production secrets هرگز در Preview استفاده نشوند

## ریسک‌ها و کاهش آن‌ها

| ریسک | mitigation |
|---|---|
| نبود membership در کد قدیمی | schema و authorization جدید از ابتدا multi-tenant |
| آپلود و فایل محلی | Blob خصوصی + upload token مجاز |
| وابستگی به worker دائمی | Workflows/Queues با interface مستقل |
| ناسازگاری dimension مدل‌ها | embedding profile + generation + validation |
| نشت credential | encryption at rest + redaction + تست نشت |
| prompt injection اسناد | fence صریح + محدودسازی tool/action |
| هزینهٔ provider | batch، cache امن، quota و usage tracking |
| از دست رفتن قابلیت قدیمی | انتقال به `legacy/` و cut-over مرحله‌ای |

## معیار تغییر معماری

هر تغییر معماری باید همراه با مستندات، تست، `tasks.md` و گزارش فاز باشد. قابلیت جدید بدون backend واقعی، authorization، validation، تست و build موفق کامل محسوب نمی‌شود.
