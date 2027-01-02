/** Fixtures dos specs de integração do repositório de anexos (DIR-TEST-003). */
import { createAttachment } from "../factories/attachment.factory";
import { createUser } from "../factories/user.factory";
import { STORAGE_FIXTURE_USERS as USERS, STORAGE_FIXTURES as F } from "../presets/storage-fixtures.preset";
import type { SeedModule } from "../types";

export const storageFixturesModule: SeedModule = {
  name: "storage-fixtures",
  // Também em `dev`: a integração usa o mesmo DATABASE_URL do desenvolvimento.
  profiles: ["test", "dev"],
  async run(ctx) {
    const { prisma } = ctx;
    const space = await createUser(prisma, ctx.passwordHash, USERS.owner);
    const owner = { ownerPartyId: space.ownerPartyId };

    await createAttachment(prisma, { ...F.stalePending, ...owner });
    await createAttachment(prisma, { ...F.recentPending, ...owner });
    await createAttachment(prisma, { ...F.confirmedAvatar, ...owner });
    await createAttachment(prisma, { ...F.confirmedInContext, ...owner, contextId: space.contextId });
  },
};
