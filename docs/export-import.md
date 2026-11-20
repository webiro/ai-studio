# Export / Import

- `POST /api/v1/projects/{id}/export` → zip in `storage/app/exports` with `manifest.json` (format_version, project metadata, documents, sha256 list) + original files.
- Secrets are never exported (no API keys inside the bundle).
- `POST /api/v1/projects/import` → validates format_version, file presence, checksums **before** touching the database; all-or-nothing transaction; creates the project inactive with `(imported)` suffix and dispatches the normal pipeline — documents are re-embedded with the destination's provider/model, avoiding Qdrant snapshot cross-version issues by design.
- Import is admin-only; export download is guarded against path traversal.
