import { getClient, MODEL } from "../../../shared/llm.js";
import { pool, closePool } from "../../../shared/db.js";
import { embed, aPgVector } from "./embeddings.js";

const client = getClient();
const TOP_K = 6;

async function main() {
  const pregunta =
    process.argv[2] ?? "¿Con qué tecnologías ha trabajado esta persona desde 2020?";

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
    console.log("No hay fragmentos indexados. Ejecuta primero: npm run p03:ingest");
    return;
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
      "Cita las fuentes como [1], [2]. Si la respuesta no está en el contexto, dilo claramente.",
    messages: [
      {
        role: "user",
        content: `Contexto:\n${contexto}\n\nPregunta: ${pregunta}`,
      },
    ],
  });

  const texto = respuesta.content
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("\n");

  console.log(`\n${texto}\n`);
  console.log("Fuentes:");
  rows.forEach((r, i) =>
    console.log(`  [${i + 1}] ${r.source} (similitud ${Number(r.similitud).toFixed(2)})`),
  );
}

main()
  .catch((error) => {
    console.error("Error:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
