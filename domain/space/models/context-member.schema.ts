import { z } from "zod";

export const ContextMemberRoleSchema = z.enum(["OWNER", "ADMIN", "MEMBER", "DEPENDENT"]);
export const ContextMemberStatusSchema = z.enum(["PENDING", "ACTIVE", "REMOVED"]);

/** Vínculo de uma pessoa com um espaço, no que interessa para decidir o acesso. */
export const ContextMemberSchema = z.object({
  contextId: z.number().int().positive(),
  partyId: z.number().int().positive(),
  role: ContextMemberRoleSchema,
  status: ContextMemberStatusSchema,
});

export type ContextMemberRole = z.infer<typeof ContextMemberRoleSchema>;
export type ContextMemberStatus = z.infer<typeof ContextMemberStatusSchema>;
export type ContextMember = z.infer<typeof ContextMemberSchema>;
