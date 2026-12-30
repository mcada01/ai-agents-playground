import { readFileSync } from "node:fs";
import { pool, closePool } from "../shared/db.js";

function leerSql(nombre: string): string {
  return readFileSync(new URL(`../db/${nombre}`, import.meta.url), "utf8");
}

async function main() {
  await pool.query(leerSql("01_demo.sql"));
  console.log("✔ Datos de ejemplo creados (productos, ventas).");

  try {
    await pool.query(leerSql("02_vector.sql"));
    console.log("✔ Tablas de RAG creadas (documents, chunks).");
  } catch (error) {
    console.warn(
      "⚠ No se pudo crear la extensión pgvector. Los proyectos 01 y 02 funcionan igual.\n" +
        "  Para el proyecto 03 instala pgvector o usa `docker compose up -d`.\n" +
        `  Detalle: ${(error as Error).message}`,
    );
  }
}

main()
  .catch((error) => {
    console.error("Error inicializando la base de datos:", error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
