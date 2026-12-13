import type { ContextMember, ContextMemberRole } from "../models/context-member.schema";
import type { SpaceAccess } from "../models/space-access.schema";

const VIEW_ROLES: ContextMemberRole[] = ["OWNER", "ADMIN", "MEMBER"];
const MANAGE_ROLES: ContextMemberRole[] = ["OWNER", "ADMIN"];

/** Permissões derivadas do papel; `null` para quem não é membro ativo (DIR-DOM-006). */
export function resolveSpaceAccess(
  member: Pick<ContextMember, "role" | "status"> | null,
): SpaceAccess | null {
  if (member?.status !== "ACTIVE") return null;

  return {
    canViewBalances: VIEW_ROLES.includes(member.role),
    canManageBalances: MANAGE_ROLES.includes(member.role),
  };
}
