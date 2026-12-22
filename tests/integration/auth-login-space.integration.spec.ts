/** O que o login lê de `space` com as fixtures de `auth` (DIR-TEST-003). */
import { afterAll, describe, expect, it } from "vitest";
import { spaceQueries } from "@/domain/space/infra/instances";
import { prisma } from "@/lib/server/prisma";
import {
  AUTH_FIXTURE_NAMES as NAMES,
  AUTH_FIXTURE_USERS as USERS,
} from "@/prisma/seed/presets/auth-fixtures.preset";

type Fixture = (typeof USERS)[keyof typeof USERS];

async function partyId(user: Fixture) {
  const auth = await prisma.auth.findUnique({ where: { email: user.email } });
  if (!auth) throw new Error(`fixture "${user.email}" não existe: rode npm run db:seed:reset`);
  return auth.partyId;
}

afterAll(() => prisma.$disconnect());

describe("login: espaço padrão e espaços ativos", () => {
  it("dono de dois espaços: o padrão é o mais antigo", async () => {
    const id = await partyId(USERS.twoOwners);
    const active = await spaceQueries.findActiveByParty(id);

    expect(await spaceQueries.findDefaultByParty(id)).toEqual({
      contextId: active.find((s) => s.name === USERS.twoOwners.defaultContextName)?.id,
    });
    expect(active.map((s) => s.name)).toEqual([USERS.twoOwners.defaultContextName, NAMES.twoOwnersSecond]);
  });

  it("sem vínculo de dono ativo: sem padrão, mas com o espaço onde é membro", async () => {
    const id = await partyId(USERS.onlyMember);

    expect(await spaceQueries.findDefaultByParty(id)).toBeNull();
    expect((await spaceQueries.findActiveByParty(id)).map((s) => s.name)).toEqual([NAMES.sharedWithOnlyMember]);
  });

  it("sem nenhum vínculo ativo: nada", async () => {
    const id = await partyId(USERS.noSpace);

    expect(await spaceQueries.findDefaultByParty(id)).toBeNull();
    expect(await spaceQueries.findActiveByParty(id)).toEqual([]);
  });
});

