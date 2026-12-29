/** Fixtures dos specs de integração de `space`: acesso por papel e situação, lista de espaços e espaço padrão (DIR-TEST-003). */
import { ContextMemberRole, ContextMemberStatus } from "../../generated/prisma/enums";
import { addMember, createSharedContext } from "../factories/context.factory";
import { createUser } from "../factories/user.factory";
import { SPACE_FIXTURE_NAMES as NAMES, SPACE_FIXTURE_USERS as USERS } from "../presets/space-fixtures.preset";
import type { SeedModule } from "../types";

export const spaceFixturesModule: SeedModule = {
  name: "space-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const mk = (input: (typeof USERS)[keyof typeof USERS]) => createUser(prisma, ctx.passwordHash, input);

    const owner = await mk(USERS.owner);
    const admin = await mk(USERS.admin);
    const member = await mk(USERS.member);
    const dependent = await mk(USERS.dependent);
    const pending = await mk(USERS.pending);
    const removed = await mk(USERS.removed);
    await mk(USERS.outsider);
    const multi = await mk(USERS.multi);
    const twoOwners = await mk(USERS.twoOwners);

    const roles = [
      [admin, ContextMemberRole.ADMIN, ContextMemberStatus.ACTIVE],
      [member, ContextMemberRole.MEMBER, ContextMemberStatus.ACTIVE],
      [dependent, ContextMemberRole.DEPENDENT, ContextMemberStatus.ACTIVE],
      [pending, ContextMemberRole.MEMBER, ContextMemberStatus.PENDING],
      [removed, ContextMemberRole.OWNER, ContextMemberStatus.REMOVED],
    ] as const;
    for (const [user, role, status] of roles) {
      await addMember(prisma, owner, { partyId: user.ownerPartyId, role, status });
    }

    // Espaços do `multi`, criados em sequência para a ordem por `createdAt` ser estável.
    const adminOf = await createSharedContext(prisma, owner.ownerPartyId, NAMES.adminOf);
    await addMember(prisma, adminOf, { partyId: multi.ownerPartyId, role: ContextMemberRole.ADMIN });
    const memberOf = await createSharedContext(prisma, owner.ownerPartyId, NAMES.memberOf);
    await addMember(prisma, memberOf, { partyId: multi.ownerPartyId, role: ContextMemberRole.MEMBER });
    const removedFrom = await createSharedContext(prisma, owner.ownerPartyId, NAMES.removedFrom);
    await addMember(prisma, removedFrom, {
      partyId: multi.ownerPartyId,
      role: ContextMemberRole.MEMBER,
      status: ContextMemberStatus.REMOVED,
    });

    await createSharedContext(prisma, twoOwners.ownerPartyId, NAMES.twoOwnersSecond, ContextMemberRole.OWNER);
  },
};
