# AI Agents Playground

Mini proyectos para practicar el desarrollo de **agentes de IA** con **Node.js, TypeScript y PostgreSQL**. Cada carpeta en `projects/` es independiente, pequeña y enfocada en un concepto.

| Proyecto | Concepto | Comando |
|---|---|---|
| [01-chat-streaming](projects/01-chat-streaming) | Streaming + salida estructurada con Zod | `npm run p01` |
| [02-agent-tools](projects/02-agent-tools) | Loop de agente con herramientas y SQL de solo lectura | `npm run p02` |
| [03-rag-pgvector](projects/03-rag-pgvector) | RAG con embeddings locales y pgvector | `npm run p03:ingest` y `npm run p03:ask` |

## Requisitos
- Node.js 20.6 o superior
- PostgreSQL 15+ (con la extensión [pgvector](https://github.com/pgvector/pgvector) para el proyecto 03), o Docker
- Una API key de Anthropic

## Instalación
```bash
# 1. Instalar dependencias (esto fija las versiones actuales en package.json)
npm install @anthropic-ai/sdk zod pg dotenv @huggingface/transformers
npm install -D typescript tsx @types/node @types/pg

# 2. Variables de entorno
cp .env.example .env        # en Windows: copy .env.example .env
# edita .env: ANTHROPIC_API_KEY y DATABASE_URL

# 3. Base de datos
createdb ai_playground      # o usa: docker compose up -d
npm run db:init

# 4. Probar
npm run p01
```

## Abrir en VS Code
Abre la carpeta y acepta las extensiones recomendadas. Para explorar la base de datos usa la extensión de PostgreSQL de Microsoft. Para depurar, abre un archivo de `projects/*/src/` y pulsa F5 ("Depurar archivo actual").

## Estructura
```
projects/      mini proyectos
shared/        cliente del LLM, conexión a Postgres, configuración
db/            SQL de datos de ejemplo y tablas de pgvector
scripts/       utilidades (inicializar la base de datos)
```

## Próximos pasos
- [ ] 04 · Evals: set de casos que mide la calidad del agente y corre en CI
- [ ] 05 · Servidor MCP propio
- [ ] 06 · Skills y multiagente
- [ ] 07 · Agente de agenda (Google Calendar + recordatorios)

## Costos
Los embeddings del proyecto 03 son locales y gratis. Las llamadas al modelo (proyectos 01, 02 y 03) se pagan por uso; con un modelo pequeño y mensajes cortos el costo de practicar es bajo.
