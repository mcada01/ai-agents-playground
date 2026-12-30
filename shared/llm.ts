import Anthropic from "@anthropic-ai/sdk";
import { config } from "./config.js";

export const MODEL = config.model;

export function getClient(): Anthropic {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error(
      "Falta ANTHROPIC_API_KEY. Copia .env.example a .env y completa la clave.",
    );
  }
  return new Anthropic();
}

/**
 * Fecha y hora actual en Bogotá más un calendario de los próximos 7 días,
 * para que el modelo no tenga que calcular qué fecha es "el jueves" o "mañana".
 */
export function ahoraEnBogota(ahora: Date = new Date()): string {
  const tz = "America/Bogota";
  const diaDeSemana = (f: Date) =>
    f.toLocaleDateString("es-CO", { weekday: "long", timeZone: tz });
  const fecha = (f: Date) => f.toLocaleDateString("sv-SE", { timeZone: tz });
  const fechaHora = ahora.toLocaleString("sv-SE", { timeZone: tz });
  const proximos = Array.from({ length: 7 }, (_, i) => {
    const f = new Date(ahora.getTime() + (i + 1) * 86_400_000);
    return `${diaDeSemana(f)} ${fecha(f)}`;
  }).join(", ");
  return `${diaDeSemana(ahora)} ${fechaHora} (zona ${tz}). Próximos días: ${proximos}`;
}
