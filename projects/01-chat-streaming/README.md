# 01 · Streaming chat and structured output

## What it shows
- A basic LLM call with a `system prompt`.
- **Streaming** the answer token by token.
- **Structured output**: turning free text ("dentist on Thursday at 3pm") into a JSON object validated with Zod.
- Giving the model time context (current date and time zone) so it can resolve "Thursday" or "tomorrow".

Prompts and answers are in Spanish.

## How to run it
```bash
npm run p01
npm run p01 -- "¿Qué es RAG?" "Reunión con Ana mañana a las 10 por 30 minutos"
```

## How it works
1. `demoStreaming` uses `client.messages.stream` and writes each chunk to the console.
2. `demoEstructurada` defines a schema with Zod, passes it as a tool and forces its use with `tool_choice`. The response is validated with `EventoSchema.parse` before being used.

## What I learned / limitations
This was my first hands-on work with LLMs and agents.
- Streaming shows the answer as it is generated, so the user doesn't wait for the whole text.
- Model output is external input: I validate it with Zod before using it.
- The model needs the current date and time zone to resolve "Thursday" or "tomorrow".
- The current date is not enough: the model turned "Thursday" into a Friday. I now include a 7-day calendar in the system prompt, so it looks the date up instead of calculating it.
- A valid format is not a correct value: the wrong date passed the Zod validation.
- Limitation: if validation fails there is no retry, and ambiguous dates are not confirmed with the user.
