/** Integração dos repositórios de `auth` contra o banco semeado com `auth-fixtures` (DIR-TEST-003). */
import { afterAll, describe, expect, it } from "vitest";
import { spaceQueries } from "@/domain/space/infra/instances";
import { bindAuthRepository, bindPartyRepository, authQueries, authRepository, partyQueries, partyRepository } from "../instances";
import { DomainError } from "@/lib/domain-error";
import { prisma } from "@/lib/server/prisma";
import {
  AUTH_FIXTURE_AVATARS as AVATARS,
  AUTH_FIXTURE_DEPENDENT as DEPENDENT,
  AUTH_FIXTURE_DOCUMENT as DOCUMENT,
  AUTH_FIXTURE_NAMES as NAMES,
  AUTH_FIXTURE_USERS as USERS,
} from "@/prisma/seed/presets/auth-fixtures.preset";


type Fixture = (typeof USERS)[keyof typeof USERS];

async function partyId(user: Fixture) {
  const auth = await prisma.auth.findUnique({ where: { email: user.email } });
  if (!auth) throw new Error(`fixture "${user.email}" não existe: rode npm run db:seed:reset`);
  return auth.partyId;
}

class Rollback extends Error {}

/** Roda `work` numa transação e desfaz tudo, para os specs de escrita não deixarem resíduo. */
async function inRolledBackTx(work: (tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0]) => Promise<void>) {
  await expect(
    prisma.$transaction(async (tx) => {
      await work(tx);
      throw new Rollback();
    }),
  ).rejects.toBeInstanceOf(Rollback);
}

afterAll(() => prisma.$disconnect());

describe("auth: findByEmail", () => {
  it("devolve a credencial do e-mail", async () => {
    const found = await authQueries.findByEmail(USERS.login.email);

    expect(found).toMatchObject({ email: USERS.login.email, partyId: await partyId(USERS.login) });
    expect(found?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it("devolve null para e-mail desconhecido", async () => {
    expect(await authQueries.findByEmail("ninguem@teste.com")).toBeNull();
  });
});

describe("auth: updateLastLoginAt", () => {
  it("grava o instante do login", async () => {
    const id = await partyId(USERS.login);
    const at = new Date("2026-06-01T10:00:00Z");

    await authRepository.updateLastLoginAt(id, at);

    expect((await prisma.auth.findUniqueOrThrow({ where: { partyId: id } })).lastLoginAt).toEqual(at);
  });
});

describe("party: findProfileById", () => {
  it("devolve nome, e-mail, iniciais e a chave do avatar", async () => {
    const found = await partyQueries.findProfileById(await partyId(USERS.avatarKey));

    expect(found).toMatchObject({
      name: USERS.avatarKey.name,
      email: USERS.avatarKey.email,
      avatarUrl: AVATARS.key,
      initials: "FA",
    });
  });

  it("devolve avatar como URL completa, como caminho e sem avatar", async () => {
    expect((await partyQueries.findProfileById(await partyId(USERS.avatarUrl)))?.avatarUrl).toBe(AVATARS.url);
    expect((await partyQueries.findProfileById(await partyId(USERS.avatarPath)))?.avatarUrl).toBe(AVATARS.path);
    expect((await partyQueries.findProfileById(await partyId(USERS.avatarNone)))?.avatarUrl).toBeNull();
  });

  it("devolve e-mail vazio para pessoa sem credencial", async () => {
    const dependent = await prisma.party.findFirst({ where: { name: DEPENDENT.name } });
    if (!dependent) throw new Error("fixture do dependente não existe: rode npm run db:seed:reset");

    expect(await partyQueries.findProfileById(dependent.id)).toMatchObject({ name: DEPENDENT.name, email: "" });
  });

  it("devolve null para pessoa inexistente", async () => {
    expect(await partyQueries.findProfileById(2_000_000_000)).toBeNull();
  });
});

describe("party: findByDocumentNumber", () => {
  it("encontra o CPF já usado e devolve null para um livre", async () => {
    expect(await partyQueries.findByDocumentNumber(DOCUMENT.taken)).toMatchObject({ id: await partyId(USERS.login) });
    expect(await partyQueries.findByDocumentNumber("11144477735")).toBeNull();
  });
});

describe("party e auth: create", () => {
  it("cria pessoa e credencial na mesma transação", async () => {
    await inRolledBackTx(async (tx) => {
      const party = await bindPartyRepository(tx).create({
        name: "Fixture Cadastro Novo",
        documentNumber: "11144477735",
        phone: null,
        birthDate: null,
      });
      const auth = await bindAuthRepository(tx).create({
        partyId: party.id,
        email: "fixture-auth-cadastro-novo@teste.com",
        passwordHash: "hash",
      });

      expect(party).toEqual({ id: expect.any(Number), name: "Fixture Cadastro Novo" });
      expect(auth).toEqual({ partyId: party.id, email: "fixture-auth-cadastro-novo@teste.com" });
    });

    expect(await partyQueries.findByDocumentNumber("11144477735")).toBeNull();
  });

  it("recusa CPF repetido com DomainError", async () => {
    await expect(
      partyRepository.create({ name: "Duplicado", documentNumber: DOCUMENT.taken, phone: null, birthDate: null }),
    ).rejects.toThrow(new DomainError("CPF já cadastrado"));
  });

  it("recusa e-mail repetido com DomainError", async () => {
    await inRolledBackTx(async (tx) => {
      const party = await bindPartyRepository(tx).create({
        name: "Outra Pessoa",
        documentNumber: "11144477735",
        phone: null,
        birthDate: null,
      });

      await expect(
        bindAuthRepository(tx).create({ partyId: party.id, email: USERS.login.email, passwordHash: "hash" }),
      ).rejects.toThrow(new DomainError("E-mail já cadastrado"));
    });
  });
});

describe("party: updateAvatar", () => {
  it("grava a chave do avatar", async () => {
    await inRolledBackTx(async (tx) => {
      const id = await partyId(USERS.avatarNone);

      await bindPartyRepository(tx).updateAvatar(id, "fixtures/auth/novo.png");

      expect((await tx.party.findUniqueOrThrow({ where: { id } })).avatarUrl).toBe("fixtures/auth/novo.png");
    });
  });
});

describe("space (usado pelo login): espaço padrão e espaços ativos", () => {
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

describe("party: create com data de nascimento civil", () => {
  it("grava o dia civil como meia-noite UTC", async () => {
    await inRolledBackTx(async (tx) => {
      const party = await bindPartyRepository(tx).create({
        name: "Fixture Nascimento",
        documentNumber: "11144477735",
        birthDate: "1994-03-12",
      });

      expect((await tx.party.findUniqueOrThrow({ where: { id: party.id } })).birthDate).toEqual(new Date("1994-03-12T00:00:00Z"));
    });
  });
});
