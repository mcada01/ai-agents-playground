import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, ahoraEnBogota } from "../../../shared/llm.js";
import { pool, closePool } from "../../../shared/db.js";

const client = getClient();

// ---------------------------------------------------------------------------
// Herramientas que el agente puede usar
// ---------------------------------------------------------------------------
const tools: Anthropic.Tool[] = [
  {
    name: "fecha_hora_actual",
    description: "Devuelve la fecha y hora actual en Bogotá.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "esquema_db",
    description:
      "Lista las tablas y columnas de la base de datos. Úsala antes de escribir SQL.",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "consultar_sql",
    description:
      "Ejecuta UNA consulta SELECT de solo lectura en PostgreSQL y devuelve hasta 50 filas.",
    input_schema: {
      type: "object",
      properties: {
        sql: { type: "string", description: "Consulta SELECT" },
      },
      required: ["sql"],
    },
  },
];

type Handler = (input: Record<string, unknown>) => Promise<string>;

const handlers: Record<string, Handler> = {
  fecha_hora_actual: async () => ahoraEnBogota(),

  esquema_db: async () => {
    const { rows } = await pool.query(
      `SELECT table_name, column_name, data_type
         FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name IN ('productos', 'ventas')
        ORDER BY table_name, ordinal_position`,
    );
    return JSON.stringify(rows);
  },

  consultar_sql: async (input) => {
    const sql = String(input.sql ?? "").trim().replace(/;+\s*$/, "");

    // Primera barrera: solo SELECT / WITH y una sola sentencia.
    if (!/^(select|with)\b/i.test(sql) || sql.includes(";")) {
      return "Error: solo se permite una consulta SELECT.";
    }

    // Segunda barrera (la importante): transacción de solo lectura con timeout.
    // Aunque el modelo intente escribir, PostgreSQL lo rechaza.
    const conexion = await pool.connect();
    try {
      await conexion.query("BEGIN READ ONLY");
      await conexion.query("SET LOCAL statement_timeout = '3000'");
      const { rows } = await conexion.query(sql);
      await conexion.query("ROLLBACK");
      return JSON.stringify(rows.slice(0, 50));
    } catch (error) {
      await conexion.query("ROLLBACK").catch(() => {});
      return `Error SQL: ${(error as Error).message}`;
    } finally {
      conexion.release();
    }
  },
};

// ---------------------------------------------------------------------------
// El loop del agente: pensar -> usar herramienta -> observar -> repetir
// ---------------------------------------------------------------------------
async function ejecutarAgente(pregunta: string, maxPasos = 8): Promise<string> {
  const mensajes: Anthropic.MessageParam[] = [
    { role: "user", content: pregunta },
  ];

  for (let paso = 1; paso <= maxPasos; paso++) {
    const respuesta = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system:
        "Eres un analista de datos. Responde en español. " +
        "Consulta primero el esquema, luego escribe SQL. Los precios están en pesos colombianos.",
      tools,
      messages: mensajes,
    });

    mensajes.push({ role: "assistant", content: respuesta.content });

    // Si el modelo ya no pide herramientas, terminó.
    if (respuesta.stop_reason !== "tool_use") {
      return respuesta.content
        .flatMap((b) => (b.type === "text" ? [b.text] : []))
        .join("\n");
    }

    const resultados: Anthropic.ToolResultBlockParam[] = [];
    for (const bloque of respuesta.content) {
      if (bloque.type !== "tool_use") continue;

      console.log(`  [paso ${paso}] herramienta: ${bloque.name}`, bloque.input);

      let salida: string;
      try {
        const handler = handlers[bloque.name];
        salida = handler
          ? await handler(bloque.input as Record<string, unknown>)
          : `Herramienta desconocida: ${bloque.name}`;
      } catch (error) {
        salida = `Error: ${(error as Error).message}`;
      }

      resultados.push({
        type: "tool_result",
        tool_use_id: bloque.id,
        content: salida,
      });
    }

    mensajes.push({ role: "user", content: resultados });
  }

  return "Se alcanzó el máximo de pasos sin una respuesta final.";
}

async function main() {
  const pregunta =
    process.argv[2] ??
    "¿Cuál fue el producto más vendido en los últimos 30 días y cuánto ingreso generó?";

  console.log(`Pregunta: ${pregunta}\n`);
  const respuesta = await ejecutarAgente(pregunta);
  console.log(`\nRespuesta:\n${respuesta}`);
}

main()
  .catch((error) => {
    console.error("Error:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
