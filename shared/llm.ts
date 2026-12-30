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

/** Fecha y hora actual en Bogotá, útil para dársela al modelo en el system prompt. */
export function ahoraEnBogota(): string {
  const tz = "America/Bogota";
  const dia = new Date().toLocaleDateString("es-CO", {
    weekday: "long",
    timeZone: tz,
  });
  const fechaHora = new Date().toLocaleString("sv-SE", { timeZone: tz });
  return `${dia} ${fechaHora} (zona ${tz})`;
}
