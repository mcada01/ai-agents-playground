# AI Agents Playground

Mini proyectos para practicar el desarrollo de **agentes de IA** con **Node.js, TypeScript y PostgreSQL**. Cada carpeta en `projects/` es independiente, pequeña y enfocada en un solo concepto. No usan frameworks de agentes: el código es corto y explícito para poder entender qué pasa en cada paso.

![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520.6-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15%2B-4169E1?logo=postgresql&logoColor=white)

## Proyectos

| Proyecto                                        | Qué demuestra                                                   | Comando                                  |
| ----------------------------------------------- | --------------------------------------------------------------- | ---------------------------------------- |
| [01-chat-streaming](projects/01-chat-streaming) | Respuestas en streaming y salida estructurada validada con Zod  | `npm run p01`                            |
| [02-agent-tools](projects/02-agent-tools)       | Loop de agente con herramientas y consultas SQL de solo lectura | `npm run p02`                            |
| [03-rag-pgvector](projects/03-rag-pgvector)     | RAG con embeddings locales y búsqueda vectorial con pgvector    | `npm run p03:ingest` y `npm run p03:ask` |

### Ejemplos

```bash
# 01: streaming + texto libre convertido en un objeto validado
npm run p01 -- "¿Qué es un embedding?" "Recuérdame llamar al banco mañana a las 8am, 15 minutos"

# 02: el agente consulta la base de datos por su cuenta
npm run p02 -- "¿Cuántas unidades se vendieron por categoría este mes?"

# 03: indexa los documentos de projects/03-rag-pgvector/docs y pregunta sobre ellos
npm run p03:ingest
npm run p03:ask -- "¿Qué es RAG?"
```

## Demo web

Una página sencilla para mostrar los tres proyectos a personas no técnicas, sin usar la terminal. Cada pestaña incluye preguntas de ejemplo para no tener que escribir en una demo.

```bash
docker compose up -d   # o tu PostgreSQL local
npm run web
# abre http://localhost:3000
```

| Pestaña                         | Proyecto | Qué se ve                                                                                                                                                |
| ------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Chat**                        | 01       | La respuesta aparece palabra por palabra. Además, una frase como "dentista el jueves a las 3pm" se convierte en una ficha de evento con datos validados. |
| **Pregúntale a los datos**      | 02       | Los pasos del agente en vivo, la consulta SQL que escribe y una tabla con el resultado.                                                                  |
| **Pregúntale a los documentos** | 03       | La respuesta con los fragmentos que consultó y su porcentaje de parecido. Si la respuesta no está en los documentos, lo dice.                            |

Para la pestaña de documentos, ejecuta antes `npm run p03:ingest`.

El servidor está en [web/server.ts](web/server.ts) y la página en [web/public/index.html](web/public/index.html). No usa dependencias extra. Solo escucha en `127.0.0.1` (tu equipo) y limita las preguntas a 30 por hora y 300 caracteres cada una, para proteger tu saldo. Si la publicas en internet, protégela con contraseña: cualquiera que la abra gastaría tu API key.

## Requisitos

- **Node.js 20.6 o superior**
- **PostgreSQL 15+** con la extensión [pgvector](https://github.com/pgvector/pgvector) (solo para el proyecto 03), **o Docker**
- Una **API key de Anthropic**, desde la [consola de desarrolladores](https://console.anthropic.com). La API se paga por uso y es independiente de una suscripción a Claude.ai.

## Instalación

```bash
# 1. Clonar e instalar dependencias
git clone https://github.com/mcada01/ai-agents-playground.git
cd ai-agents-playground
npm install

# 2. Variables de entorno
cp .env.example .env        # en Windows: copy .env.example .env
# edita .env: ANTHROPIC_API_KEY y DATABASE_URL

# 3. Base de datos (elige una opción, ver abajo)

# 4. Crear tablas y datos de ejemplo
npm run db:init

# 5. Probar
npm run p01
```

### Variables de entorno

| Variable            | Descripción                                                                      |
| ------------------- | -------------------------------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | Tu clave de la API de Anthropic                                                  |
| `ANTHROPIC_MODEL`   | Modelo a usar. Uno pequeño basta para practicar (por defecto `claude-haiku-5-5`) |
| `DATABASE_URL`      | Cadena de conexión a PostgreSQL                                                  |

El archivo `.env` está en `.gitignore`. No lo subas nunca al repositorio.

### Base de datos

**Opción A: Docker (recomendada, incluye pgvector)**

```bash
docker compose up -d
```

El contenedor expone PostgreSQL en el puerto **5433**, para no chocar con una instalación local en el 5432. Usa esta URL en el `.env`:

```
DATABASE_URL=postgres://postgres:postgres@localhost:5433/ai_playground
```

Para detenerlo conservando los datos: `docker compose stop`. Evita `docker compose down -v`, que borra el volumen.

**Opción B: PostgreSQL local**

Crea la base y apunta el `.env` a tu servidor:

```bash
createdb ai_playground
```

```
DATABASE_URL=postgres://postgres:TU_PASSWORD@localhost:5432/ai_playground
```

Si la contraseña tiene caracteres especiales (`@`, `#`, `/`, `:`), codifícalos en la URL (`@` → `%40`, `#` → `%23`).

Los proyectos 01 y 02 funcionan sin pgvector. Sin la extensión, `npm run db:init` crea los datos de ejemplo y avisa de que el proyecto 03 no estará disponible.

## Cómo está organizado

```
projects/      mini proyectos, cada uno con su propio README
web/           demo web con una pestaña por proyecto
shared/        cliente del LLM, conexión a Postgres y configuración
db/            SQL de datos de ejemplo y tablas de pgvector
scripts/       utilidades (inicializar la base de datos)
```

## Ideas clave de cada proyecto

- **01 · Streaming y salida estructurada.** Muestra la respuesta del modelo token a token. Para obtener datos fiables a partir de texto libre, obliga al modelo a "llamar" una herramienta cuyo esquema es el formato deseado y lo valida con Zod.
- **02 · Agente con herramientas.** Un loop escrito a mano: el modelo elige una herramienta, el código la ejecuta, devuelve el resultado y repite hasta tener una respuesta. El SQL que genera el modelo corre en una transacción `READ ONLY` con `statement_timeout`, así que es la propia base de datos la que impide escrituras, y hay un límite de pasos para evitar bucles infinitos.
- **03 · RAG con pgvector.** Divide documentos en fragmentos, genera embeddings **locales** (sin costo) con `@huggingface/transformers`, los guarda en PostgreSQL y recupera los más cercanos a la pregunta. El modelo responde citando las fuentes.

## Desarrollo

```bash
npm run typecheck    # verifica los tipos con TypeScript
```

El repositorio incluye configuración para VS Code: acepta las extensiones recomendadas y, para depurar, abre un archivo de `projects/*/src/` y pulsa F5 ("Depurar archivo actual").

## Costos

Los embeddings del proyecto 03 son locales y gratuitos. Las llamadas al modelo (proyectos 01, 02 y 03) se pagan por uso: con un modelo pequeño y mensajes cortos, el costo de practicar es bajo. Puedes seguir el gasto en la sección _Usage_ de la consola de Anthropic.

## Próximos pasos

- [ ] 04 · Evals: conjunto de casos que mide la calidad del agente y corre en CI
- [ ] 05 · Servidor MCP propio
- [ ] 06 · Skills y multiagente
- [ ] 07 · Agente de agenda (Google Calendar + recordatorios)
