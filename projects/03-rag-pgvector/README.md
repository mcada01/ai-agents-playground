# 03 · RAG with PostgreSQL + pgvector

## What it shows
- A complete **RAG** pipeline: split documents into chunks → generate embeddings → store them in PostgreSQL → search by similarity → answer with citations.
- **Free local embeddings** with `paraphrase-multilingual-MiniLM-L12-v2` (no extra API key).
- Vector search with `pgvector` (cosine distance and HNSW index).
- Answers grounded in the retrieved context, with sources cited.

Documents, prompts and answers are in Spanish.

## Requirements
The **pgvector** extension installed in your PostgreSQL. If that is difficult on Windows, use the `docker-compose.yml` at the root (`docker compose up -d`), which already includes it.

## How to run it
```bash
npm run db:init
npm run p03:ingest
npm run p03:ask
npm run p03:ask -- "¿Qué es pgvector?"
```

Replace the files in `docs/` with your own documents (for example your resume) and run `p03:ingest` again. The first run downloads the embedding model (~120 MB).

## What I learned / limitations
- RAG means retrieving relevant fragments first and then asking the model to answer from them.
- Chunk size matters: I split by paragraphs into blocks of about 600 characters.
- The embedding model matters: an English-oriented one missed relevant fragments in my Spanish documents, so I switched to a multilingual one and added the section title to each chunk.
- Limitation: it returns up to 6 fragments even if none is relevant; there is no similarity threshold.
- Next step: build a set of test questions to measure retrieval quality.
