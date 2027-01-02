import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";

/** Dados para criar a pessoa no cadastro. `birthDate` é data civil (`DIR-ARQ-002`). */
export const CreatePartySchema = z.object({
  name: z.string().trim().min(2, "Nome deve ter pelo menos 2 caracteres"),
  documentNumber: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  birthDate: CivilDateSchema.nullable().optional(),
});

export type CreateParty = z.infer<typeof CreatePartySchema>;

/** Identidade mínima devolvida por uma escrita ou por uma busca de existência. */
export interface PartyRef {
  id: number;
  name: string;
}
