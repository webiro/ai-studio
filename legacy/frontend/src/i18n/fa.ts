export default {
  app: { name: 'AI Studio', tagline: 'پلتفرم دستیارهای هوشمند وبیرو' },
  nav: { dashboard: 'داشبورد', projects: 'پروژه‌ها', documents: 'اسناد', chat: 'تست چت', evaluation: 'ارزیابی', settings: 'تنظیمات فنی', providers: 'هوش مصنوعی (Provider)', services: 'سرویس‌ها', queue: 'صف پردازش', logout: 'خروج' },
  auth: { login: 'ورود', email: 'ایمیل', password: 'رمز عبور', loginFailed: 'اطلاعات ورود صحیح نیست', welcome: 'خوش آمدید', subtitle: 'برای ادامه وارد شوید' },
  dashboard: {
    title: 'داشبورد', projects: 'پروژه‌ها', activeProjects: 'پروژه‌های فعال', documents: 'اسناد', indexed: 'پردازش‌شده', pending: 'در صف', failed: 'ناموفق', chunks: 'چانک‌ها',
    services: 'وضعیت سرویس‌ها', mysql: 'دیتابیس', redis: 'کش', qdrant: 'وکتور دیتابیس', processing: 'پردازش اسناد',
    queue: 'صف پردازش', workers: 'ورکر فعال', safeMode: 'حالت امن', paused: 'مکث‌شده', ram: 'مصرف RAM',
    unknown: 'نامشخص', on: 'فعال', off: 'غیرفعال', recentActivity: 'آخرین فعالیت‌ها', recentErrors: 'آخرین خطاها', noData: 'اطلاعاتی نیست',
  },
  projects: {
    title: 'مدیریت پروژه‌ها', new: 'پروژه جدید', name: 'نام پروژه', description: 'توضیحات', slug: 'شناسه', status: 'وضعیت', docsCount: 'اسناد', created: 'ایجاد', actions: 'عملیات',
    edit: 'ویرایش', delete: 'حذف', deleteConfirm: 'با حذف پروژه «{{name}}» همه اسناد و تنظیمات آن حذف می‌شود. مطمئنید؟',
    active: 'فعال', inactive: 'غیرفعال', empty: 'هنوز پروژه‌ای نساخته‌اید', search: 'جستجوی پروژه…', saved: 'ذخیره شد', deleted: 'حذف شد',
    export: 'خروجی (Export)', import: 'ورودی (Import)', exporting: 'در حال ساخت خروجی…', download: 'دانلود فایل خروجی',
  },
  evaluation: {
    title: 'ارزیابی بازیابی', newDataset: 'مجموعه آزمایشی جدید', datasetName: 'نام مجموعه', items: 'پرسش‌ها', question: 'سؤال', expectedDoc: 'شناسه سند مرجع',
    run: 'اجرای ارزیابی', running: 'در حال اجرا…', recall: 'Recall@K', precision: 'Precision@K', mrr: 'MRR', hit: 'Hit Rate', latency: 'میانگین تأخیر', runs: 'نتایج اجراها',
    empty: 'مجموعه‌ای تعریف نشده', noRuns: 'هنوز ارزیابی اجرا نشده', selectProject: 'انتخاب پروژه',
  },
  settings: {
    title: 'تنظیمات فنی', resources: 'منابع سخت‌افزاری', processing: 'پردازش اسناد', chunking: 'چانکینگ', embedding: 'Embedding', rag: 'RAG',
    save: 'ذخیره', saved: 'تنظیمات ذخیره شد', reset: 'بازگشت به پیش‌فرض', modified: 'تغییر یافته', default: 'پیش‌فرض',
    safeMode: 'حالت امن (Safe Mode)', maxWorkers: 'تعداد Worker', queuePaused: 'صف مکث‌شده',
  },
  providers: {
    title: 'سرویس‌دهنده‌های هوش مصنوعی', new: 'افزودن Provider', name: 'نام', driver: 'نوع', baseUrl: 'آدرس پایه', apiKey: 'API Key', apiKeyHint: 'برای حفظ کلید فعلی خالی بگذارید',
    defaultModel: 'مدل پیش‌فرض', embeddingModel: 'مدل Embedding', enabled: 'فعال', isDefault: 'پیش‌فرض', test: 'تست اتصال', testing: 'در حال تست…',
    testOk: 'اتصال موفق', testFailed: 'اتصال ناموفق', empty: 'هنوز Provider ثبت نشده', saved: 'ذخیره شد', lastTest: 'آخرین تست',
  },
  chat: { title: 'تست چت (Playground)', placeholder: 'سؤال خود را بنویسید…', send: 'ارسال', sources: 'منابع پاسخ', noAnswer: 'پاسخ مستند و قابل اتکایی در پایگاه دانش پیدا نشد.', latency: 'زمان پاسخ', empty: 'برای شروع، یک پروژه انتخاب و سؤال بپرسید', selectProject: 'انتخاب پروژه', clear: 'پاک کردن' },
  common: { loading: 'در حال بارگذاری…', save: 'ذخیره', cancel: 'انصراف', confirm: 'تأیید', close: 'بستن', retry: 'تلاش مجدد', error: 'خطا', success: 'موفق', yes: 'بله', no: 'خیر', required: 'الزامی', page: 'صفحه' },
  theme: { light: 'روشن', dark: 'تیره' },
  lang: { switch: 'English' },
}
