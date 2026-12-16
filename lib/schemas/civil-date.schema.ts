import { z } from "zod";

/** Data civil, `"YYYY-MM-DD"` (DIR-ARQ-002). */
export const CivilDateSchema = z.iso.date("Data inválida");
