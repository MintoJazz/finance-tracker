/** Fixtures dos specs de integração de `auth`: login, perfil, cadastro duplicado e avatar (DIR-TEST-003). */
import { ContextMemberRole, ContextMemberStatus } from "../../generated/prisma/enums";
import { addMember, createSharedContext } from "../factories/context.factory";
import { createAttachment } from "../factories/attachment.factory";
import { createDependent } from "../factories/dependent.factory";
import { createUser } from "../factories/user.factory";
import {
  AUTH_FIXTURE_ATTACHMENTS as ATTACHMENTS,
  AUTH_FIXTURE_AVATARS as AVATARS,
  AUTH_FIXTURE_DEPENDENT as DEPENDENT,
  AUTH_FIXTURE_DOCUMENT as DOCUMENT,
  AUTH_FIXTURE_NAMES as NAMES,
  AUTH_FIXTURE_USERS as USERS,
} from "../presets/auth-fixtures.preset";
import type { SeedModule } from "../types";

export const authFixturesModule: SeedModule = {
  name: "auth-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const mk = (input: (typeof USERS)[keyof typeof USERS]) => createUser(prisma, ctx.passwordHash, input);

    const login = await mk(USERS.login);
    await prisma.party.update({
      where: { id: login.ownerPartyId },
      data: { documentNumber: DOCUMENT.taken, phone: DOCUMENT.phone },
    });

    const twoOwners = await mk(USERS.twoOwners);
    await createSharedContext(prisma, twoOwners.ownerPartyId, NAMES.twoOwnersSecond, ContextMemberRole.OWNER);

    // O espaço de quem perde o vínculo de dono passa para o `login`, para nenhum espaço ficar sem gestor (DIR-DB-005).
    const handOver = async (scope: { contextId: number; ownerPartyId: number }) => {
      await addMember(prisma, scope, { partyId: login.ownerPartyId, role: ContextMemberRole.OWNER });
      await prisma.contextMember.updateMany({
        where: { partyId: scope.ownerPartyId, contextId: scope.contextId },
        data: { status: ContextMemberStatus.REMOVED, removedAt: new Date() },
      });
    };

    // Sem vínculo de dono ativo, mas membro ativo de outro espaço.
    const onlyMember = await mk(USERS.onlyMember);
    await handOver(onlyMember);
    const shared = await createSharedContext(prisma, login.ownerPartyId, NAMES.sharedWithOnlyMember);
    await addMember(prisma, shared, { partyId: onlyMember.ownerPartyId, role: ContextMemberRole.MEMBER });

    // Nenhum vínculo ativo.
    const noSpace = await mk(USERS.noSpace);
    await handOver(noSpace);

    const avatars = [
      [USERS.avatarKey, AVATARS.key],
      [USERS.avatarUrl, AVATARS.url],
      [USERS.avatarPath, AVATARS.path],
    ] as const;
    for (const [input, avatarUrl] of avatars) {
      const scope = await mk(input);
      await prisma.party.update({ where: { id: scope.ownerPartyId }, data: { avatarUrl } });
    }
    await mk(USERS.avatarNone);

    // Pessoa sem `Auth`: perfil com e-mail vazio.
    await createDependent(prisma, login.ownerPartyId, DEPENDENT);

    const uploader = await mk(USERS.uploader);
    const stranger = await mk(USERS.stranger);
    await createAttachment(prisma, { ...ATTACHMENTS.confirmed, ownerPartyId: uploader.ownerPartyId });
    await createAttachment(prisma, { ...ATTACHMENTS.pending, ownerPartyId: uploader.ownerPartyId });
    await createAttachment(prisma, { ...ATTACHMENTS.strangers, ownerPartyId: stranger.ownerPartyId });
  },
};
