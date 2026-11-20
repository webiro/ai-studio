# Testing

- Backend: `php artisan test` — 28 feature tests: auth (login/rate limit/inactive), RBAC 403 paths, projects CRUD + slug uniqueness, settings constraints + history, document upload (extension/duplicate/auth), full pipeline happy-path + failure marking, RAG chat (citations, no-answer, injection guard), export/import (checksum tamper, bad manifest).
- Processing: `python -m pytest tests` — Persian normalization (ی/ک, digits, ZWNJ, whitespace, semantics) + chunkers (size bounds, word boundaries, paragraph split).
- Frontend: `npm run build` (tsc strict) must pass; RTL/LTR + fa/en + dark mode verified in browser against the Docker stack.
- OS scenarios: macOS verified on Apple Silicon (2026-11-21). Windows scripts exist but were NOT executed on real Windows hardware — do not mark verified without an actual run.
