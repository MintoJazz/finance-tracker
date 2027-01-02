import { randomBytes, randomInt } from "node:crypto";

/** Identificador impossível de adivinhar. */
export const randomId = (): string => randomBytes(32).toString("base64url");

/** Código de 6 dígitos, com zeros à esquerda. */
export const randomCode = (): string => randomInt(0, 1_000_000).toString().padStart(6, "0");
