// Demo web de los proyectos 01, 02 y 03 para mostrarlos a un público no técnico.
// Sin dependencias extra: usa el servidor HTTP de Node y Server-Sent Events.
import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, ahoraEnBogota } from "../shared/llm.js";
import { pool } from "../shared/db.js";
import { embed, aPgVector } from "../projects/03-rag-pgvector/src/embeddings.js";

const PORT = Number(process.env.WEB_PORT ?? 3000);
const MAX_PREGUNTA = 300; // caracteres
const MAX_PREGUNTAS_POR_HORA = 30; // tope global para proteger tu saldo
const AQUI = path.dirname(fileURLToPath(import.meta.url));

const client = getClient();

type Emitir = (evento: string, datos: unknown) => void;

// ===========================================================================
// Pestaña 1: chat con streaming (proyecto 01)
// ===========================================================================
async function chatStreaming(pregunta: string, emitir: Emitir) {
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 500,
    system:
      "Responde en español, de forma clara y breve, sin jerga técnica. " +
      "Escribe en texto plano: sin Markdown, sin asteriscos ni almohadillas.",
    messages: [{ role: "user", content: pregunta }],
  });
  stream.on("text", (texto) => emitir("texto", { texto }));
  const final = await stream.finalMessage();
  emitir("fin", {
    entrada: final.usage.input_tokens,
    salida: final.usage.output_tokens,
  });
}

// ===========================================================================
// Pestaña 1 (parte 2): salida estructurada con Zod (proyecto 01)
// ===========================================================================
const EventoSchema = z.object({
  titulo: z.string().describe("Título corto del evento"),
  inicio_iso: z
    .string()
    .describe("Fecha y hora de inicio en ISO 8601 con zona, ej. 2026-11-19T15:00:00-05:00"),
  duracion_min: z
    .number()
    .int()
    .positive()
    .describe("Duración en minutos; usa 60 si no se indica"),
  ubicacion: z.string().nullable().describe("Lugar, o null si no se menciona"),
});

async function extraerEvento(texto: string) {
  const { $schema: _omitido, ...schema } = z.toJSONSchema(EventoSchema);
  const respuesta = await client.messages.create({
    model: MODEL,
    max_tokens: 500,
    system: `Extraes eventos de calendario del texto del usuario. Ahora es ${ahoraEnBogota()}.`,
    tools: [
      {
        name: "extraer_evento",
        description: "Registra los datos del evento mencionado por el usuario",
        input_schema: schema as Anthropic.Tool["input_schema"],
      },
    ],
    tool_choice: { type: "tool", name: "extraer_evento" },
    messages: [{ role: "user", content: texto }],
  });
  const bloque = respuesta.content.find((b) => b.type === "tool_use");
  if (!bloque || bloque.type !== "tool_use") {
    throw new Error("El modelo no devolvió datos estructurados");
  }
  return EventoSchema.parse(bloque.input); // nunca confíes ciegamente en el modelo
}

// ===========================================================================
// Pestaña 2: agente con herramientas y SQL de solo lectura (proyecto 02)
// ===========================================================================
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
      properties: { sql: { type: "string", description: "Consulta SELECT" } },
      required: ["sql"],
    },
  },
];

interface Resultado {
  texto: string;
  filas?: Record<string, unknown>[];
}

async function ejecutarHerramienta(
  nombre: string,
  input: Record<string, unknown>,
): Promise<Resultado> {
  if (nombre === "fecha_hora_actual") return { texto: ahoraEnBogota() };

  if (nombre === "esquema_db") {
    const { rows } = await pool.query(
      `SELECT table_name, column_name, data_type
         FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name IN ('productos', 'ventas')
        ORDER BY table_name, ordinal_position`,
    );
    return { texto: JSON.stringify(rows) };
  }

  if (nombre === "consultar_sql") {
    const sql = String(input.sql ?? "").trim().replace(/;+\s*$/, "");
    if (!/^(select|with)\b/i.test(sql) || sql.includes(";")) {
      return { texto: "Error: solo se permite una consulta SELECT." };
    }
    // La barrera real: transacción de solo lectura con timeout.
    const conexion = await pool.connect();
    try {
      await conexion.query("BEGIN READ ONLY");
      await conexion.query("SET LOCAL statement_timeout = '3000'");
      const { rows } = await conexion.query(sql);
      await conexion.query("ROLLBACK");
      const filas = rows.slice(0, 50);
      return { texto: JSON.stringify(filas), filas };
    } catch (error) {
      await conexion.query("ROLLBACK").catch(() => {});
      return { texto: `Error SQL: ${(error as Error).message}` };
    } finally {
      conexion.release();
    }
  }

  return { texto: `Herramienta desconocida: ${nombre}` };
}

async function ejecutarAgente(pregunta: string, emitir: Emitir, maxPasos = 8) {
  const mensajes: Anthropic.MessageParam[] = [{ role: "user", content: pregunta }];

  for (let paso = 1; paso <= maxPasos; paso++) {
    const respuesta = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system:
        "Eres un analista de datos. Responde en español, de forma clara y sin jerga técnica. " +
        "Consulta primero el esquema, luego escribe SQL. Los precios están en pesos colombianos. " +
        "Si la pregunta no tiene que ver con los datos de productos y ventas, dilo amablemente. " +
        "Escribe en texto plano: sin Markdown, sin asteriscos ni tablas; usa frases y guiones simples.",
      tools,
      messages: mensajes,
    });
    mensajes.push({ role: "assistant", content: respuesta.content });

    if (respuesta.stop_reason !== "tool_use") {
      const texto = respuesta.content
        .flatMap((b) => (b.type === "text" ? [b.text] : []))
        .join("\n");
      emitir("respuesta", { texto });
      return;
    }

    const resultados: Anthropic.ToolResultBlockParam[] = [];
    for (const bloque of respuesta.content) {
      if (bloque.type !== "tool_use") continue;
      const input = bloque.input as Record<string, unknown>;
      emitir("paso", { herramienta: bloque.name, sql: input.sql ?? null });

      let salida: Resultado;
      try {
        salida = await ejecutarHerramienta(bloque.name, input);
      } catch (error) {
        salida = { texto: `Error: ${(error as Error).message}` };
      }
      if (salida.filas) emitir("datos", { filas: salida.filas });
      resultados.push({
        type: "tool_result",
        tool_use_id: bloque.id,
        content: salida.texto,
      });
    }
    mensajes.push({ role: "user", content: resultados });
  }
  emitir("respuesta", { texto: "Se alcanzó el máximo de pasos sin una respuesta final." });
}

// ===========================================================================
// Pestaña 3: RAG con pgvector (proyecto 03)
// ===========================================================================
const TOP_K = 6;

async function listarDocumentos() {
  const { rows } = await pool.query(
    `SELECT d.source, count(c.id)::int AS fragmentos
       FROM documents d LEFT JOIN chunks c ON c.document_id = d.id
      GROUP BY d.source ORDER BY d.source`,
  );
  return rows as { source: string; fragmentos: number }[];
}

async function preguntarDocumentos(pregunta: string) {
  // 1) Retrieval: buscar los fragmentos más cercanos a la pregunta.
  const [vector] = await embed([pregunta]);
  const { rows } = await pool.query(
    `SELECT c.content, d.source,
            1 - (c.embedding <=> $1::vector) AS similitud
       FROM chunks c
       JOIN documents d ON d.id = c.document_id
      ORDER BY c.embedding <=> $1::vector
      LIMIT $2`,
    [aPgVector(vector), TOP_K],
  );
  if (rows.length === 0) {
    return { sinDatos: true as const };
  }

  // 2) Augmented generation: dar esos fragmentos como contexto al modelo.
  const contexto = rows
    .map((r, i) => `[${i + 1}] (${r.source})\n${r.content}`)
    .join("\n\n");
  const respuesta = await client.messages.create({
    model: MODEL,
    max_tokens: 1500,
    system:
      "Responde en español usando SOLO el contexto dado. " +
      "Cita las fuentes como [1], [2]. Si la respuesta no está en el contexto, dilo claramente. " +
      "Escribe en texto plano: sin Markdown, sin asteriscos; usa frases y guiones simples.",
    messages: [
      { role: "user", content: `Contexto:\n${contexto}\n\nPregunta: ${pregunta}` },
    ],
  });
  const texto = respuesta.content
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("\n");

  return {
    sinDatos: false as const,
    texto,
    fuentes: rows.map((r, i) => ({
      n: i + 1,
      source: String(r.source),
      similitud: Number(r.similitud),
      fragmento: String(r.content),
    })),
  };
}

// ===========================================================================
// Servidor HTTP
// ===========================================================================
let ventana = { inicio: Date.now(), usadas: 0 };
function hayCupo(): boolean {
  if (Date.now() - ventana.inicio > 3_600_000) ventana = { inicio: Date.now(), usadas: 0 };
  return ventana.usadas++ < MAX_PREGUNTAS_POR_HORA;
}

function leerCuerpo(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let cuerpo = "";
    req.on("data", (trozo) => {
      cuerpo += trozo;
      if (cuerpo.length > 10_000) reject(new Error("Cuerpo demasiado grande"));
    });
    req.on("end", () => resolve(cuerpo));
    req.on("error", reject);
  });
}

function json(res: http.ServerResponse, estado: number, datos: unknown) {
  res.writeHead(estado, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(datos));
}

/** Lee y valida el texto del usuario y descuenta del cupo. Devuelve null si ya respondió con error. */
async function leerTexto(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  campo: string,
): Promise<string | null> {
  const cuerpo = JSON.parse(await leerCuerpo(req)) as Record<string, unknown>;
  const texto = String(cuerpo[campo] ?? "").trim();
  if (!texto || texto.length > MAX_PREGUNTA) {
    json(res, 400, { error: `Escribe un texto de hasta ${MAX_PREGUNTA} caracteres.` });
    return null;
  }
  if (!hayCupo()) {
    json(res, 429, { error: "Se alcanzó el límite de preguntas por hora de la demo." });
    return null;
  }
  return texto;
}

/** Responde como flujo de eventos (SSE) y captura errores del trabajo. */
async function enFlujo(
  res: http.ServerResponse,
  trabajo: (emitir: Emitir) => Promise<void>,
) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });
  const emitir: Emitir = (evento, datos) =>
    res.write(`event: ${evento}\ndata: ${JSON.stringify(datos)}\n\n`);
  try {
    await trabajo(emitir);
  } catch (error) {
    console.error("Error:", (error as Error).message);
    emitir("error", { mensaje: "No se pudo completar la consulta. Intenta de nuevo." });
  }
  res.end();
}

const servidor = http.createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/" || req.url === "/index.html")) {
      const html = await readFile(path.join(AQUI, "public", "index.html"));
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (req.method === "GET" && req.url === "/api/documentos") {
      try {
        json(res, 200, { documentos: await listarDocumentos() });
      } catch {
        json(res, 200, { documentos: [], aviso: "No hay tablas de RAG. Ejecuta npm run db:init." });
      }
      return;
    }

    if (req.method === "POST" && req.url === "/api/chat") {
      const texto = await leerTexto(req, res, "pregunta");
      if (texto === null) return;
      await enFlujo(res, (emitir) => chatStreaming(texto, emitir));
      return;
    }

    if (req.method === "POST" && req.url === "/api/evento") {
      const texto = await leerTexto(req, res, "texto");
      if (texto === null) return;
      try {
        json(res, 200, { evento: await extraerEvento(texto) });
      } catch (error) {
        console.error("Error:", (error as Error).message);
        json(res, 500, { error: "No se pudo interpretar el texto. Intenta de nuevo." });
      }
      return;
    }

    if (req.method === "POST" && req.url === "/api/agente") {
      const texto = await leerTexto(req, res, "pregunta");
      if (texto === null) return;
      await enFlujo(res, (emitir) => ejecutarAgente(texto, emitir));
      return;
    }

    if (req.method === "POST" && req.url === "/api/rag") {
      const texto = await leerTexto(req, res, "pregunta");
      if (texto === null) return;
      try {
        json(res, 200, await preguntarDocumentos(texto));
      } catch (error) {
        console.error("Error:", (error as Error).message);
        json(res, 500, {
          error: "No se pudo consultar los documentos. ¿Ejecutaste npm run p03:ingest?",
        });
      }
      return;
    }

    res.writeHead(404).end("No encontrado");
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
});

// Solo escucha en tu propio equipo (127.0.0.1): nadie más en la red puede usarlo.
servidor.listen(PORT, "127.0.0.1", () => {
  console.log(`Demo lista en http://localhost:${PORT}`);
});
