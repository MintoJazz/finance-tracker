import { z } from "zod";
import { ContextMemberRoleSchema } from "./context-member.schema";

/** Espaço do usuário na lista de troca: o espaço, o papel dele nele e se é o próprio (padrão). */
export const UserContextOptionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  role: ContextMemberRoleSchema,
  isDefault: z.boolean().optional(),
});

export type UserContextOption = z.infer<typeof UserContextOptionSchema>;
