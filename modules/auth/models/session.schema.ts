import { z } from "zod";

/** Sessão autenticada: quem está agindo e em qual contexto financeiro. */
export const SessionPayloadSchema = z.object({
    partyId: z.number().int().positive(),
    contextId: z.number().int().positive(),
});

export type SessionPayload = z.infer<typeof SessionPayloadSchema>;
