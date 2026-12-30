# 02 · Agente con herramientas (tool calling) sobre PostgreSQL

## Qué demuestra
- El **loop de un agente** escrito a mano, sin frameworks: el modelo decide qué herramienta usar, tú la ejecutas, le devuelves el resultado y repite hasta que responde.
- Tres herramientas: `fecha_hora_actual`, `esquema_db` y `consultar_sql`.
- **Diseño seguro de herramientas**: el SQL generado por el modelo corre en una transacción `READ ONLY` con `statement_timeout`, así que PostgreSQL mismo impide escrituras.
- Límite de pasos para evitar loops infinitos.

## Cómo correrlo
```bash
npm run db:init
npm run p02
npm run p02 -- "¿Qué categoría tiene más stock?"
```

## Flujo
```
pregunta -> modelo -> tool_use (esquema_db) -> resultado -> modelo
         -> tool_use (consultar_sql) -> resultado -> modelo -> respuesta final
```

## Qué aprendí / limitaciones
- _(Anota: por qué no confiar en el SQL del modelo, qué pasa si el esquema es grande, cómo añadirías más herramientas, costo por pregunta.)_
