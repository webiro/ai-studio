# RAG

## Retrieval
- Question → provider embeddings API → Qdrant `points/search` filtered by `project_id`, `top_k` + `similarity_threshold` from settings.
- Empty/low-confidence retrieval → `has_evidence: false`, answer prefixed with an explicit disclaimer; no fabricated facts.

## Generation
- OpenAI-compatible `chat/completions` with the provider's `default_model`.
- System prompt (editable per-installation via `rag.system_prompt`) states the assistant answers only from provided context.
- Document snippets are fenced as untrusted data (`<<<DOC … DOC>>>`); an injection guard test enforces the system prompt stays authoritative (`ChatTest::test_system_prompt_is_not_influenced_by_document_content`).
- Citations: `[0]`, `[1]`… mapped back to document name + page/sheet/row + chunk text + similarity score in the API response and Chat UI.

## Conversation history
Persisted per project/user (`conversations`, `conversation_messages` with scores in `meta`).
