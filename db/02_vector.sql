-- Tablas para el proyecto 03 (RAG con pgvector).
-- Requiere la extensión pgvector instalada en tu PostgreSQL.
-- 384 = dimensiones del modelo de embeddings local (paraphrase-multilingual-MiniLM-L12-v2).

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id         SERIAL PRIMARY KEY,
  source     TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chunks (
  id          SERIAL PRIMARY KEY,
  document_id INTEGER NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  content     TEXT    NOT NULL,
  embedding   vector(384) NOT NULL
);

CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING hnsw (embedding vector_cosine_ops);
