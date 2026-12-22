/** Integração dos repositórios de espaço contra o banco semeado com `space-fixtures` (DIR-TEST-003). */
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { PrismaContextMembersRepository } from "@/modules/space/infra/repositories/context-members-prisma.repository";
import { PrismaFinancialContextRepository } from "@/modules/space/infra/repositories/financial-context-prisma.repository";
import { SPACE_FIXTURE_NAMES as NAMES, SPACE_FIXTURE_USERS as USERS } from "@/prisma/seed/presets/space-fixtures.preset";

const members = new PrismaContextMembersRepository();
const contexts = new PrismaFinancialContextRepository();

async function partyId(user: (typeof USERS)[keyof typeof USERS]) {
  const auth = await prisma.auth.findUnique({ where: { email: user.email } });
  if (!auth) throw new Error(`fixture "${user.email}" não existe: rode npm run db:seed:reset`);
  return auth.partyId;
}

async function contextId(name: string) {
  const context = await prisma.financialContext.findFirst({ where: { name } });
  if (!context) throw new Error(`fixture "${name}" não existe: rode npm run db:seed:reset`);
  return context.id;
}

afterAll(() => prisma.$disconnect());

describe("context members: findByContextAndParty", () => {
  const cases = [
    ["owner", "OWNER", "ACTIVE"],
    ["admin", "ADMIN", "ACTIVE"],
    ["member", "MEMBER", "ACTIVE"],
    ["dependent", "DEPENDENT", "ACTIVE"],
    ["pending", "MEMBER", "PENDING"],
    ["removed", "OWNER", "REMOVED"],
  ] as const;

  it.each(cases)("devolve o vínculo de %s com papel %s e situação %s", async (key, role, status) => {
    const found = await members.findByContextAndParty(await contextId(NAMES.shared), await partyId(USERS[key]));

    expect(found).toMatchObject({ role, status });
  });

  it("devolve null para quem não tem vínculo com o espaço", async () => {
    expect(await members.findByContextAndParty(await contextId(NAMES.shared), await partyId(USERS.outsider))).toBeNull();
  });
});

describe("financial contexts: findActiveContextsByParty", () => {
  it("lista só os vínculos ativos, por papel e depois por criação, com o espaço do dono como padrão", async () => {
    const found = await contexts.findActiveContextsByParty(await partyId(USERS.multi));

    expect(found.map(({ name, role, isDefault }) => ({ name, role, isDefault }))).toEqual([
      { name: USERS.multi.defaultContextName, role: "OWNER", isDefault: true },
      { name: NAMES.adminOf, role: "ADMIN", isDefault: false },
      { name: NAMES.memberOf, role: "MEMBER", isDefault: false },
    ]);
  });

  it("não lista o espaço de onde a pessoa foi removida nem o convite pendente", async () => {
    const pending = await contexts.findActiveContextsByParty(await partyId(USERS.pending));

    expect(pending.map((c) => c.name)).toEqual([USERS.pending.defaultContextName]);
  });
});

describe("financial contexts: findDefaultByParty", () => {
  it("devolve o espaço do próprio dono", async () => {
    const found = await contexts.findDefaultByParty(await partyId(USERS.owner));

    expect(found).toEqual({ contextId: await contextId(NAMES.shared) });
  });

  it("com dois espaços como dono, devolve sempre o mais antigo", async () => {
    const found = await contexts.findDefaultByParty(await partyId(USERS.twoOwners));

    expect(found).toEqual({ contextId: await contextId(USERS.twoOwners.defaultContextName) });
  });

  it("ignora o dono removido", async () => {
    const found = await contexts.findDefaultByParty(await partyId(USERS.removed));

    expect(found).toEqual({ contextId: await contextId(USERS.removed.defaultContextName) });
  });
});

describe("financial contexts: createContextWithOwner", () => {
  it("cria o espaço com o dono como OWNER ativo", async () => {
    const ownerPartyId = await partyId(USERS.outsider);
    const name = `Fixture espaço criado ${Date.now()}`;

    const created = await contexts.createContextWithOwner({ name, ownerPartyId });

    try {
      expect(created.name).toBe(name);
      const member = await members.findByContextAndParty(created.id, ownerPartyId);
      expect(member).toMatchObject({ role: "OWNER", status: "ACTIVE" });
      expect(member?.joinedAt).toBeInstanceOf(Date);
    } finally {
      await prisma.financialContext.delete({ where: { id: created.id } });
    }
  });
});
