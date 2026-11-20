# Embeddings

- Provider abstraction: any OpenAI-compatible `/embeddings` endpoint (PastaCloud/others if compatible).
- Model + dimension handling: the collection is created with the probed dimension of the configured model; switching embedding models requires **Reindex** (delete + re-run pipeline). Old data is kept until a successful reindex.
- Batch size, timeout, retries are Technical Settings (`processing.embedding.*`).
- Persian retrieval quality must be measured with the Evaluation module (Recall@K / MRR / Hit Rate on a real Persian dataset) before claiming any model is "best" — the harness is provided; results depend on your documents and provider.
