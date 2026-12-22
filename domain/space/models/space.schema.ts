import { z } from "zod";

export const CreateSpaceWithOwnerSchema = z.object({
  name: z.string().trim().min(1, "Nome do espaço é obrigatório"),
  ownerPartyId: z.number().int().positive(),
});

export type CreateSpaceWithOwner = z.infer<typeof CreateSpaceWithOwnerSchema>;
