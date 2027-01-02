import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 10;
/** O bcrypt ignora o que passa de 72 bytes: melhor recusar do que cortar a senha em silêncio. */
const PASSWORD_MAX_BYTES = 72;

/** Regra de senha nova (cadastro e troca). O login aceita senhas antigas, mais curtas. */
export const NewPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres`)
  .refine((value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES, "A senha é longa demais");
