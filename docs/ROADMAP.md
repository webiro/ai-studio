# نقشهٔ راه Webiro AI Studio

## اهداف

- محصول قابل استقرار روی `studio.webiro.ir`
- فارسی به‌عنوان زبان و راست‌به‌چپ پیش‌فرض
- فونت self-hosted وزیرمتن برای فارسی و Inter برای انگلیسی
- معماری Vercel-first، serverless و multi-tenant-ready
- حفظ قابلیت‌های مفید نسخهٔ قدیمی بدون انتقال ضعف‌های امنیتی آن
- خروجی production، نه prototype یا dashboard نمایشی

## ترتیب فازها

| فاز | خروجی | وابستگی |
|---|---|---|
| ۰ | ممیزی، معماری، نقشه راه، قواعد پروژه | — |
| ۱ | پوستهٔ Next.js، design system، i18n، RTL/LTR، theme | ۰ |
| ۲ | Neon/Drizzle/pgvector، auth، workspace و authorization | ۱ |
| ۳ | Blob خصوصی و مدیریت امن اسناد | ۲ |
| ۴ | parser registry، normalization و chunking | ۳ |
| ۵ | embedding، vector search و hybrid retrieval | ۲، ۴ |
| ۶ | Workflows/Queues و job ماندگار | ۳، ۴، ۵ |
| ۷ | provider management و credential encryption | ۲، ۵ |
| ۸ | assistant و RAG runtime | ۵، ۶، ۷ |
| ۹ | Playground و evaluation | ۸ |
| ۱۰ | Public API و آماده‌سازی SaaS | ۲، ۸ |
| ۱۱ | import/export، reliability و security suite | ۳–۱۰ |
| ۱۲ | استقرار production روی دامنهٔ وبیرو | ۱۱ |

## استراتژی مهاجرت

1. کد قدیمی بدون حذف به `legacy/` منتقل شود.
2. پوستهٔ Next.js مستقل و deployable ساخته شود.
3. مدل داده و authorization چندمستأجری قبل از انتقال UI پیاده شود.
4. قابلیت‌های قدیمی به‌ترتیب به adapterها و moduleهای جدید منتقل شوند.
5. فقط پس از موفقیت E2E، امنیت، migration و build، cut-over انجام شود.
6. کد legacy تا تأیید نهایی حفظ و در README به‌عنوان archive مشخص شود.

## ریسک‌های فنی

- دسترسی به Vercel Workflows/Queues ممکن است محدود باشد؛ interface جایگزین باید از ابتدا وجود داشته باشد.
- pgvector و dimension مدل‌ها باید قبل از indexing اعتبارسنجی شوند.
- استخراج scanned PDF بدون OCR قابل تضمین نیست.
- providerهای OpenAI-compatible همیشه API یکسان ندارند؛ adapter باید بر اساس مستندات رسمی نوشته شود.
- آپلود بزرگ باید مستقیم به Blob برود و از API عبور نکند.
- migration production نباید خودکار و مخرب باشد.

## معیار خروج هر فاز

- کد واقعی و قابل اجرا
- تست مرتبط موفق
- `pnpm build` موفق
- به‌روزرسانی `tasks.md` و مستندات
- بررسی امنیتی و دسترسی tenant
- کامیت Conventional Commit
- پوش روی GitHub
- گزارش کوتاه فاز شامل تغییرات، تست‌ها، build، امنیت، کارهای باقی‌مانده و اثرات استقرار

## توصیهٔ بعدی

فاز چهار تکمیل شده است: parser registry، نرمال‌سازی فارسی/عربی، چهار استراتژی chunking، ingestion tenant-aware و chunk explorer آماده‌اند. فاز پنج باید embedding provider-independent، اعتبارسنجی dimension، ذخیرهٔ pgvector و similarity/hybrid retrieval را اضافه کند؛ تا پیش از آن هیچ ادعای آمادهٔ جست‌وجو برای اسناد قطعه‌بندی‌شده مطرح نمی‌شود.
