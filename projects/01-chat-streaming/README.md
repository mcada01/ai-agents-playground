# 01 · Chat con streaming y salida estructurada

## Qué demuestra
- Llamada básica a un LLM con `system prompt`.
- **Streaming** de la respuesta token a token.
- **Salida estructurada**: convertir texto libre ("dentista el jueves a las 3pm") en un objeto JSON validado con Zod.
- Dar contexto temporal al modelo (fecha actual y zona horaria) para resolver "el jueves" o "mañana".

## Cómo correrlo
```bash
npm run p01
npm run p01 -- "¿Qué es RAG?" "Reunión con Ana mañana a las 10 por 30 minutos"
```

## Cómo funciona
1. `demoStreaming` usa `client.messages.stream` y escribe cada fragmento en consola.
2. `demoEstructurada` define un schema con Zod, lo pasa como herramienta y fuerza su uso con `tool_choice`. La respuesta se valida con `EventoSchema.parse` antes de usarla.

## Qué aprendí / limitaciones
- _(Escribe aquí tus notas: por qué validar la salida, qué pasa si la fecha es ambigua, etc.)_
