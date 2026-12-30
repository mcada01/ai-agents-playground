import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getClient, MODEL, ahoraEnBogota } from "../../../shared/llm.js";

const client = getClient();

// ---------------------------------------------------------------------------
// 1) Streaming: la respuesta aparece palabra por palabra
// ---------------------------------------------------------------------------
async function demoStreaming(pregunta: string) {
  console.log("\n=== 1) Streaming ===\n");

  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 500,
    system: "Responde en español, de forma clara y breve.",
    messages: [{ role: "user", content: pregunta }],
  });

  stream.on("text", (texto) => process.stdout.write(texto));

  const final = await stream.finalMessage();
  console.log(
    `\n\n[tokens entrada: ${final.usage.input_tokens} | salida: ${final.usage.output_tokens}]`,
  );
}

// ---------------------------------------------------------------------------
// 2) Salida estructurada: texto libre -> objeto validado con Zod
//    Truco: se obliga al modelo a "llamar" una herramienta cuyo schema es el
//    formato que queremos recibir.
// ---------------------------------------------------------------------------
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

async function demoEstructurada(texto: string) {
  console.log("\n=== 2) Salida estructurada ===\n");
  console.log(`Texto: "${texto}"`);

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

  // Nunca confíes ciegamente en la salida del modelo: valídala.
  const evento = EventoSchema.parse(bloque.input);
  console.log("\nEvento validado:\n", evento);
}

async function main() {
  const pregunta =
    process.argv[2] ?? "Explícame qué es un agente de IA en tres líneas.";
  const texto =
    process.argv[3] ??
    "Agéndame dentista el jueves a las 3pm, dura una hora, en la clínica Norte";

  await demoStreaming(pregunta);
  await demoEstructurada(texto);
}

main().catch((error) => {
  console.error("Error:", error.message);
  process.exitCode = 1;
});
