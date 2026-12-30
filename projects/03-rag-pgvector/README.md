# 03 · RAG con PostgreSQL + pgvector

## Qué demuestra
- Pipeline completo de **RAG**: dividir documentos en fragmentos → generar embeddings → guardarlos en PostgreSQL → buscar por similitud → responder con citas.
- **Embeddings locales y gratuitos** con `all-MiniLM-L6-v2` (sin API key adicional).
- Búsqueda vectorial con `pgvector` (distancia coseno e índice HNSW).
- Respuestas ancladas al contexto, con fuentes citadas.

## Requisitos
La extensión **pgvector** instalada en tu PostgreSQL. Si en Windows es complicado, usa el `docker-compose.yml` de la raíz (`docker compose up -d`), que ya la trae.

## Cómo correrlo
```bash
npm run db:init
npm run p03:ingest
npm run p03:ask
npm run p03:ask -- "¿Qué es pgvector?"
```

Reemplaza los archivos de `docs/` por tus propios documentos (por ejemplo tu hoja de vida) y vuelve a ejecutar `p03:ingest`. La primera ejecución descarga el modelo de embeddings (~25 MB).

## Qué aprendí / limitaciones
- _(Anota: cómo influye el tamaño de los fragmentos, qué pasa cuando la respuesta no está en los documentos, cómo medirías la calidad de la búsqueda.)_
