import { ContextMemberType, Role } from "@/modules/space/models/context-member.schema"

export class SpacePolicy {
    private static readonly rolesWithViewAccess: Role[] = ["OWNER", "ADMIN", "MEMBER"]
    private static readonly rolesWithManageAccess: Role[] = ["OWNER", "ADMIN"]

    /** Só membros ativos leem ou escrevem em um espaço (DIR-DOM-006). */
    private static readonly hasRole = (member: ContextMemberType, roles: Role[]): boolean =>
        member.status === "ACTIVE" && roles.includes(member.role)

    static readonly canViewBalances = (member: ContextMemberType): boolean => this.hasRole(member, this.rolesWithViewAccess)
    static readonly canManageBalances = (member: ContextMemberType): boolean => this.hasRole(member, this.rolesWithManageAccess)
}
