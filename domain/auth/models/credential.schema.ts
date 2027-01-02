import { z } from "zod";

/** Credencial de acesso: o que o login lê. O hash nunca sai do servidor. */
export const CredentialSchema = z.object({
  partyId: z.number().int().positive(),
  email: z.string().trim().toLowerCase().email(),
  passwordHash: z.string(),
});

export type Credential = z.infer<typeof CredentialSchema>;

export const CreateCredentialSchema = CredentialSchema.pick({ partyId: true, email: true, passwordHash: true }).extend({
  /** A conta só nasce depois que a pessoa confirma o e-mail. */
  emailVerifiedAt: z.date(),
});

export type CreateCredential = z.infer<typeof CreateCredentialSchema>;
