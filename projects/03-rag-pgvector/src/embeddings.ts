import { pipeline } from "@huggingface/transformers";

// Modelo local y gratuito: no necesita API key. La primera vez descarga ~120 MB.
// Es multilingüe, porque los documentos están en español.
// Produce vectores de 384 dimensiones (coincide con vector(384) en db/02_vector.sql).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let extractor: any = null;

export async function embed(textos: string[]): Promise<number[][]> {
  if (!extractor) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extractor = await (pipeline as any)(
      "feature-extraction",
      "Xenova/paraphrase-multilingual-MiniLM-L12-v2",
      { dtype: "q8" },
    );
  }

  const vectores: number[][] = [];
  for (const texto of textos) {
    const salida = await extractor(texto, { pooling: "mean", normalize: true });
    vectores.push(Array.from(salida.data as Float32Array));
  }
  return vectores;
}

/** Formato de texto que entiende pgvector: "[0.1,0.2,...]" */
export function aPgVector(vector: number[]): string {
  return `[${vector.join(",")}]`;
}
