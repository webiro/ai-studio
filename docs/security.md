# Security

- Auth: Sanctum personal tokens, rate-limited login (5/min per account+IP), inactive users blocked.
- RBAC: `super_admin | admin | developer | viewer`; admin-gated writes enforced server-side (`role.admin` middleware) and covered by tests (403 paths).
- Provider API keys: `encrypted` cast at rest; masked (`abcd••••••••wxyz`) in all responses; never logged; the `api_key` field is never returned by the API.
- Uploads: extension whitelist, size limit from settings, stored outside webroot under `storage/app/documents/{project}/{sha256}.{ext}`; download via guarded route.
- Path traversal: export download validates exact filename pattern.
- SQL/XSS/CSRF: Eloquent bindings + React escaping; API is token-authenticated (no cookie sessions).
- Prompt injection: document content is fenced and labeled untrusted; system prompt authored server-side; covered by test.
- Activity log (`activity_logs`) records auth, project/document/provider events without secrets.
- Docker: pinned images, no root-required host mounts, only Nginx exposed, `.env` git-ignored.
