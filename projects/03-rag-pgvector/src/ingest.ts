import { readdirSync, readFileSync } from "node:fs";
import { pool, closePool } from "../../../shared/db.js";
import { embed, aPgVector } from "./embeddings.js";

const DOCS_DIR = new URL("../docs/", import.meta.url);
const TAMANO_CHUNK = 600; // caracteres aproximados por fragmento

/**
 * Parte el texto por párrafos y los junta hasta ~TAMANO_CHUNK caracteres.
 * Cada fragmento empieza con el título de su sección, para no perder el contexto.
 */
function dividirEnChunks(texto: string): string[] {
  const parrafos = texto
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let titulo = "";
  let actual = "";
  const cerrar = () => {
    if (actual) chunks.push(titulo ? `${titulo}\n\n${actual}` : actual);
    actual = "";
  };

  for (const parrafo of parrafos) {
    if (parrafo.startsWith("#")) {
      cerrar();
      titulo = parrafo.replace(/^#+\s*/, "");
      continue;
    }
    if (actual && actual.length + parrafo.length > TAMANO_CHUNK) cerrar();
    actual = actual ? `${actual}\n\n${parrafo}` : parrafo;
  }
  cerrar();
  return chunks;
}

async function main() {
  const archivos = readdirSync(DOCS_DIR).filter((f) => f.endsWith(".md"));
  console.log(`Indexando ${archivos.length} documento(s)...`);

  for (const archivo of archivos) {
    const texto = readFileSync(new URL(archivo, DOCS_DIR), "utf8");
    const chunks = dividirEnChunks(texto);
    const vectores = await embed(chunks);

    // Reindexar: borra el documento anterior (los chunks caen por ON DELETE CASCADE).
    await pool.query("DELETE FROM documents WHERE source = $1", [archivo]);
    const { rows } = await pool.query(
      "INSERT INTO documents (source) VALUES ($1) RETURNING id",
      [archivo],
    );
    const documentId = rows[0].id as number;

    for (let i = 0; i < chunks.length; i++) {
      await pool.query(
        `INSERT INTO chunks (document_id, chunk_index, content, embedding)
         VALUES ($1, $2, $3, $4::vector)`,
        [documentId, i, chunks[i], aPgVector(vectores[i])],
      );
    }
    console.log(`  ✔ ${archivo}: ${chunks.length} fragmentos`);
  }
}

main()
  .catch((error) => {
    console.error("Error:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
