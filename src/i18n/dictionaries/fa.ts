export const fa = {
  meta: {
    title: "وبیرو استودیو | پلتفرم دانش و دستیار هوشمند",
    description:
      "مدیریت اسناد، ساخت پایهٔ دانش و اجرای دستیارهای هوشمند فارسی در وبیرو استودیو.",
  },
  brand: {
    name: "وبیرو",
    product: "استودیو هوش مصنوعی",
    workspace: "فضای کاری شخصی",
  },
  common: {
    skipToContent: "رفتن به محتوای اصلی",
    openMenu: "باز کردن منو",
    closeMenu: "بستن منو",
    language: "زبان",
    languageFa: "فارسی",
    languageEn: "English",
    theme: "پوسته",
    light: "روشن",
    dark: "تاریک",
    system: "سیستم",
    soon: "به‌زودی",
    domain: "دامنهٔ production",
    foundation: "زیرساخت",
    phase: "فاز",
    current: "فعلی",
  },
  nav: {
    primary: "فضای کاری",
    overview: "نمای کلی",
    projects: "پروژه‌ها",
    knowledge: "پایه‌های دانش",
    assistants: "دستیارها",
    evaluation: "ارزیابی",
    settings: "تنظیمات",
    upcoming: "ماژول‌های در دست ساخت",
  },
  dashboard: {
    eyebrow: "زیرساخت آمادهٔ اتصال",
    title: "دانش شما، پاسخ‌های دقیق‌تر.",
    description:
      "وبیرو استودیو اسناد شما را به دانش قابل جست‌وجو تبدیل می‌کند و دستیارهای هوشمند را با استناد به منابع واقعی اجرا می‌کند.",
    heroBadge: "فاز یک · پایهٔ محصول",
    healthTitle: "سلامت سرویس",
    healthDescription:
      "وضعیت واقعی سرویس وب از مسیر سلامت داخلی خوانده می‌شود.",
    foundationTitle: "از پایه تا دستیار",
    foundationDescription:
      "مسیر ساخت محصول شفاف و فازبه‌فاز است؛ هیچ آماری تا اتصال دیتابیس نمایش داده نمی‌شود.",
    foundationItems: [
      {
        title: "دیتابیس و احراز هویت",
        description: "Neon، Drizzle، نشست امن و جداسازی فضای کاری.",
        status: "فاز دوم",
      },
      {
        title: "مدیریت اسناد",
        description: "آپلود خصوصی، اعتبارسنجی و پردازش ماندگار.",
        status: "فاز سوم",
      },
      {
        title: "موتور دانش و RAG",
        description: "embedding، retrieval هیبرید و پاسخ با منبع.",
        status: "فاز پنج تا هشت",
      },
    ],
    architectureTitle: "معماری Vercel-first",
    architectureDescription:
      "یک اپلیکیشن Next.js با Node.js Runtime و سرویس‌های مدیریت‌شده؛ بدون VPS یا worker دائمی.",
    facts: [
      { label: "Runtime", value: "Next.js 16 · Node.js" },
      { label: "Data", value: "Neon PostgreSQL · pgvector" },
      { label: "Storage", value: "Vercel Blob · private" },
      { label: "Locale", value: "فارسی / انگلیسی" },
    ],
    noteTitle: "وضعیت شفاف",
    noteDescription:
      "این صفحه پوستهٔ واقعی محصول است. آمار و داده‌های workspace پس از تکمیل دیتابیس و احراز هویت به‌صورت زنده متصل می‌شوند.",
  },
  health: {
    checking: "در حال بررسی...",
    healthy: "سالم",
    unavailable: "در دسترس نیست",
    latency: "تأخیر",
    unit: "میلی‌ثانیه",
    refresh: "بررسی دوباره",
    lastChecked: "آخرین بررسی",
  },
  notFound: {
    title: "صفحه پیدا نشد",
    description: "نشانی مورد نظر وجود ندارد یا جابه‌جا شده است.",
    backHome: "بازگشت به نمای کلی",
  },
  error: {
    title: "مشکلی پیش آمد",
    description: "در بارگذاری این بخش خطایی رخ داد. دوباره تلاش کنید.",
    retry: "تلاش دوباره",
  },
}

export type Dictionary = typeof fa
