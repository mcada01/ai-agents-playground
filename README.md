# AI Agents Playground

Small projects for practicing **AI agent** development with **Node.js, TypeScript and PostgreSQL**. Each folder in `projects/` is independent, small and focused on a single concept. No agent frameworks: the code is short and explicit, so you can follow every step. Project notes, code comments and the demo UI are in Spanish.

https://github.com/user-attachments/assets/cb2472f4-25c1-49a3-83a2-f565b9062089

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520.6-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-4169E1?logo=postgresql&logoColor=white)

![Data agent showing its steps, the SQL it wrote and the answer](docs/screenshots/data-agent.png)

## Projects

| Project | What it shows | Command |
|---|---|---|
| [01-chat-streaming](projects/01-chat-streaming) | Streaming responses and structured output validated with Zod | `npm run p01` |
| [02-agent-tools](projects/02-agent-tools) | Agent loop with tools and read-only SQL queries | `npm run p02` |
| [03-rag-pgvector](projects/03-rag-pgvector) | RAG with local embeddings and vector search with pgvector | `npm run p03:ingest` and `npm run p03:ask` |

### Examples

```bash
# 01: streaming + free text turned into a validated object
npm run p01 -- "¿Qué es un embedding?" "Recuérdame llamar al banco mañana a las 8am, 15 minutos"

# 02: the agent queries the database on its own
npm run p02 -- "¿Cuántas unidades se vendieron por categoría este mes?"

# 03: index the documents in projects/03-rag-pgvector/docs and ask about them
npm run p03:ingest
npm run p03:ask -- "¿Qué es RAG?"
```

## Web demo

A simple page to show the three projects to non-technical people, without a terminal. Each tab includes example questions.

```bash
docker compose up -d   # or your local PostgreSQL
npm run web
# open http://localhost:3000
```

| Tab | Project | What you see |
|---|---|---|
| **Chat** | 01 | The answer appears word by word. A sentence such as "dentista el jueves a las 3pm" becomes an event card with validated data. |
| **Ask the data** | 02 | The agent's steps live, the SQL it writes and a table with the result. |
| **Ask the documents** | 03 | The answer with the fragments it used and their similarity. If the answer is not in the documents, it says so. |

Run `npm run p03:ingest` before using the documents tab.

![Chat tab of the web demo](docs/screenshots/chat.png)

The server is in [web/server.ts](web/server.ts) and the page in [web/public/index.html](web/public/index.html), with no extra dependencies. It only listens on `127.0.0.1` and limits questions to 30 per hour and 300 characters each, to protect your API credit. If you deploy it, add authentication: anyone who opens it would spend your API key.

## Requirements

- **Node.js 20.6 or later**
- **PostgreSQL 15+** with [pgvector](https://github.com/pgvector/pgvector) (only for project 03), **or Docker**
- An **Anthropic API key** from the [developer console](https://console.anthropic.com). The API is pay-per-use and separate from a Claude.ai subscription.

## Setup

```bash
git clone https://github.com/mcada01/ai-agents-playground.git
cd ai-agents-playground
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: ANTHROPIC_API_KEY and DATABASE_URL
# start the database (see below)
npm run db:init             # create tables and sample data
npm run p01
```

| Variable | Description |
|---|---|
| `ANTHROPIC_API_KEY` | Your Anthropic API key |
| `ANTHROPIC_MODEL` | Model to use (default `claude-haiku-5-5`) |
| `DATABASE_URL` | PostgreSQL connection string |

`.env` is listed in `.gitignore`. Never commit it.

### Database

**Option A: Docker (recommended, includes pgvector)**

`docker compose up -d` exposes PostgreSQL on port **5433**, to avoid clashing with a local install. `.env.example` already points to it. Stop it with `docker compose stop`; `docker compose down -v` deletes the data.

**Option B: local PostgreSQL**

```bash
createdb ai_playground
```

```
DATABASE_URL=postgres://postgres:YOUR_PASSWORD@localhost:5432/ai_playground
```

Encode special characters in the password (`@` as `%40`, `#` as `%23`). Projects 01 and 02 work without pgvector.

## Project structure

```
projects/      mini projects, each with its own README
web/           web demo, one tab per project
shared/        LLM client, Postgres connection and config
db/            sample data and pgvector tables
scripts/       utilities (database setup)
```

## Key ideas

- **01 · Streaming and structured output.** To get reliable data from free text, the model is forced to call a tool whose schema is the wanted format, and the result is validated with Zod.
- **02 · Tool-using agent.** A hand-written loop: the model picks a tool, the code runs it, returns the result and repeats until there is an answer. Model-written SQL runs in a `READ ONLY` transaction with `statement_timeout`, so the database itself blocks writes, and a step limit prevents endless loops.
- **03 · RAG with pgvector.** Documents are split into chunks, embedded **locally** (free) with `@huggingface/transformers`, stored in PostgreSQL and searched by similarity. The model answers citing its sources.

## Development

```bash
npm run typecheck
```

VS Code settings are included: accept the recommended extensions and press F5 on a file in `projects/*/src/` to debug it.

## Costs

Embeddings run locally at no cost. Model calls are paid per use; with a small model and short messages, practicing is cheap.

## Roadmap

- [ ] 04 · Evals: test cases that measure agent quality and run in CI
- [ ] 05 · Own MCP server
- [ ] 06 · Skills and multi-agent
- [ ] 07 · Scheduling agent (Google Calendar and reminders)
