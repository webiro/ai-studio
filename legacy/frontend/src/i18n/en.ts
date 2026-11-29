export default {
  app: { name: 'AI Studio', tagline: 'WEBIRO AI Assistant Platform' },
  nav: { dashboard: 'Dashboard', projects: 'Projects', documents: 'Documents', chat: 'Chat Playground', evaluation: 'Evaluation', settings: 'Technical Settings', providers: 'AI Providers', services: 'Services', queue: 'Queue', logout: 'Logout' },
  auth: { login: 'Sign in', email: 'Email', password: 'Password', loginFailed: 'Invalid credentials', welcome: 'Welcome', subtitle: 'Sign in to continue' },
  dashboard: {
    title: 'Dashboard', projects: 'Projects', activeProjects: 'Active projects', documents: 'Documents', indexed: 'Indexed', pending: 'Pending', failed: 'Failed', chunks: 'Chunks',
    services: 'Service status', mysql: 'Database', redis: 'Cache', qdrant: 'Vector DB', processing: 'Processing service',
    queue: 'Processing queue', workers: 'Workers', safeMode: 'Safe Mode', paused: 'Paused', ram: 'RAM usage',
    unknown: 'Unknown', on: 'On', off: 'Off', recentActivity: 'Recent activity', recentErrors: 'Recent errors', noData: 'No data',
  },
  projects: {
    title: 'Projects', new: 'New project', export: 'Export', import: 'Import', exporting: 'Building export…', download: 'Download export', name: 'Project name', description: 'Description', slug: 'Slug', status: 'Status', docsCount: 'Documents', created: 'Created', actions: 'Actions',
    edit: 'Edit', delete: 'Delete', deleteConfirm: 'Deleting "{{name}}" removes all its documents and settings. Continue?',
    active: 'Active', inactive: 'Inactive', empty: 'No projects yet', search: 'Search projects…', saved: 'Saved', deleted: 'Deleted',
  },
  evaluation: {
    title: 'Retrieval Evaluation', newDataset: 'New dataset', datasetName: 'Dataset name', items: 'Items', question: 'Question', expectedDoc: 'Reference document id',
    run: 'Run evaluation', running: 'Running…', recall: 'Recall@K', precision: 'Precision@K', mrr: 'MRR', hit: 'Hit Rate', latency: 'Avg latency', runs: 'Run results',
    empty: 'No dataset defined', noRuns: 'No evaluation run yet', selectProject: 'Select project',
  },
  settings: {
    title: 'Technical Settings', resources: 'Resource management', processing: 'Document processing', chunking: 'Chunking', embedding: 'Embedding', rag: 'RAG',
    save: 'Save', saved: 'Settings saved', reset: 'Reset to default', modified: 'Modified', default: 'Default',
    safeMode: 'Safe Mode', maxWorkers: 'Worker count', queuePaused: 'Queue paused',
  },
  providers: {
    title: 'AI Providers', new: 'Add provider', name: 'Name', driver: 'Driver', baseUrl: 'Base URL', apiKey: 'API Key', apiKeyHint: 'Leave empty to keep the current key',
    defaultModel: 'Default model', embeddingModel: 'Embedding model', enabled: 'Enabled', isDefault: 'Default', test: 'Test connection', testing: 'Testing…',
    testOk: 'Connection successful', testFailed: 'Connection failed', empty: 'No provider registered yet', saved: 'Saved', lastTest: 'Last test',
  },
  chat: { title: 'Chat Playground', placeholder: 'Ask a question…', send: 'Send', sources: 'Sources', noAnswer: 'No reliable, document-backed answer found in the knowledge base.', latency: 'Latency', empty: 'Select a project and ask a question to start', selectProject: 'Select project', clear: 'Clear' },
  common: { loading: 'Loading…', save: 'Save', cancel: 'Cancel', confirm: 'Confirm', close: 'Close', retry: 'Retry', error: 'Error', success: 'Success', yes: 'Yes', no: 'No', required: 'Required', page: 'Page' },
  theme: { light: 'Light', dark: 'Dark' },
  lang: { switch: 'فارسی' },
}
