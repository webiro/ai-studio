import type { Dictionary } from "./fa"

export const en: Dictionary = {
  meta: {
    title: "Webiro Studio | Knowledge and AI Assistant Platform",
    description:
      "Manage documents, build knowledge bases, and run source-grounded AI assistants in Webiro Studio.",
  },
  brand: {
    name: "Webiro",
    product: "AI Studio",
    workspace: "Personal workspace",
  },
  common: {
    skipToContent: "Skip to main content",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    language: "Language",
    languageFa: "فارسی",
    languageEn: "English",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    soon: "Soon",
    domain: "Production domain",
    foundation: "Foundation",
    phase: "Phase",
    current: "Current",
  },
  nav: {
    primary: "Workspace",
    overview: "Overview",
    projects: "Projects",
    knowledge: "Knowledge bases",
    assistants: "Assistants",
    evaluation: "Evaluation",
    settings: "Settings",
    upcoming: "Modules in progress",
  },
  dashboard: {
    eyebrow: "Foundation ready to connect",
    title: "Your knowledge, more precise answers.",
    description:
      "Webiro Studio turns your documents into searchable knowledge and runs AI assistants grounded in real sources.",
    heroBadge: "Phase one · Product foundation",
    healthTitle: "Service health",
    healthDescription:
      "Live web service status is read from the internal health endpoint.",
    foundationTitle: "From foundation to assistant",
    foundationDescription:
      "The product is built in transparent phases. No metrics are shown before the database is connected.",
    foundationItems: [
      {
        title: "Database and authentication",
        description: "Neon, Drizzle, secure sessions, and workspace isolation.",
        status: "Phase two",
      },
      {
        title: "Document management",
        description: "Private uploads, validation, and durable processing.",
        status: "Phase three",
      },
      {
        title: "Knowledge and RAG engine",
        description: "Embeddings, hybrid retrieval, and source-backed answers.",
        status: "Phases five to eight",
      },
    ],
    architectureTitle: "Vercel-first architecture",
    architectureDescription:
      "One Next.js application on Node.js Runtime with managed services; no VPS or permanent worker.",
    facts: [
      { label: "Runtime", value: "Next.js 16 · Node.js" },
      { label: "Data", value: "Neon PostgreSQL · pgvector" },
      { label: "Storage", value: "Vercel Blob · private" },
      { label: "Locale", value: "English / Persian" },
    ],
    noteTitle: "Transparent status",
    noteDescription:
      "This is the real product shell. Workspace statistics and records will be connected live after the database and authentication phases.",
  },
  health: {
    checking: "Checking...",
    healthy: "Healthy",
    unavailable: "Unavailable",
    latency: "Latency",
    unit: "ms",
    refresh: "Check again",
    lastChecked: "Last checked",
  },
  notFound: {
    title: "Page not found",
    description: "The requested address does not exist or has moved.",
    backHome: "Back to overview",
  },
  error: {
    title: "Something went wrong",
    description: "This section failed to load. Please try again.",
    retry: "Try again",
  },
}
