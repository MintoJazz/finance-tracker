import type { ContextMemberRole } from "../../models/context-member.schema";

export const CONTEXT_ROLE_LABELS: Record<ContextMemberRole, string> = {
  OWNER: "Proprietário",
  ADMIN: "Administrador",
  MEMBER: "Membro",
  DEPENDENT: "Dependente",
};

export function getRoleLabel(role: ContextMemberRole): string {
  return CONTEXT_ROLE_LABELS[role] ?? role;
}
