import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "@/prisma/seed/presets/card-fixtures.preset";
import { CardSummarySchema } from "../../models/card.schema";
import { makeCardQueries } from "../instances";

// A soma é de `movements` e a vigência, de `agreements`: aqui entram versões diretas das duas
const sumByBalance = async (balanceIds: number[]) => {
    const rows = await prisma.movement.groupBy({
        by: ["balanceId"],
        where: { balanceId: { in: balanceIds } },
        _sum: { amount: true },
    });
    return new Map(rows.map((row) => [row.balanceId, row._sum.amount ?? 0]));
};
const started = (date: Date) => date.getTime() <= Date.now();

const queries = makeCardQueries(sumByBalance, {
    sumEffectiveAmount: (entries) =>
        entries.filter((entry) => started(entry.effectiveAt)).reduce((sum, entry) => sum + entry.amount, 0),
    hasEntriesAfter: (entries) => entries.some((entry) => !started(entry.effectiveAt)),
    resolveEffectiveRule: (rules) => rules.find((rule) => started(rule.effectiveFrom)),
});

afterAll(() => prisma.$disconnect());

async function contextOf(email: string): Promise<number> {
    const member = await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email } } } });
    return member.contextId;
}

describe("CardPrismaQueries", () => {
    it("lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015)", async () => {
        const row = await prisma.balance.findFirst({
            where: { balanceType: "CREDIT", removedAt: null },
        });
        assert.ok(row, "o seed precisa ter um cartão");

        const byId = await queries.findCardById(row.id, row.contextId);
        const active = await queries.listActiveCards(row.contextId);
        const page = await queries.listCardsByContextId(row.contextId, { page: 1, pageSize: 200 });

        assert.ok(CardSummarySchema.safeParse(byId).success);
        assert.deepEqual(active.find((item) => item.id === row.id), byId);
        assert.deepEqual(page.data, active);
    });

    it("busca por ID inclui arquivado, marcado como tal, e as listas não (DIR-ARQ-010)", async () => {
        const archived = await prisma.balance.findFirst({
            where: { balanceType: "CREDIT", removedAt: { not: null } },
        });
        assert.ok(archived, "o seed precisa ter um cartão arquivado");

        const byId = await queries.findCardById(archived.id, archived.contextId);
        const details = await queries.findCardDetailsById(archived.id, archived.contextId);
        const active = await queries.listActiveCards(archived.contextId);

        assert.equal(byId?.isArchived, true);
        assert.equal(details?.isArchived, true);
        assert.ok(!active.some((item) => item.id === archived.id));
    });

    it("não devolve um cartão de outro contexto", async () => {
        const row = await prisma.balance.findFirst({ where: { balanceType: "CREDIT" } });
        assert.ok(row, "o seed precisa ter um cartão");

        assert.equal(await queries.findCardById(row.id, -1), null);
    });
});

describe("Cartão contra as fixtures", () => {
    let contextId: number;
    beforeAll(async () => {
        contextId = await contextOf(USERS.owner.email);
    });

    const byName = async (name: string) => {
        const cards = await queries.listActiveCards(contextId);
        const card = cards.find((item) => item.name === name);
        assert.ok(card, `fixture ausente: ${name}`);
        return card;
    };

    it("limite e prazos ignoram o que está agendado", async () => {
        const card = await byName(F.scheduled.name);
        assert.equal(card.limit, F.scheduled.limit);
        assert.equal(card.usedLimit, F.scheduled.purchase.amount);
        assert.equal(card.closingDay, F.scheduled.closingDay);
        assert.equal(card.dueDay, F.scheduled.dueDay);
    });

    it("saldo a favor não aumenta o limite e o estouro não fica negativo", async () => {
        assert.equal((await byName(F.credit.name)).usedLimit, 0);
        assert.equal((await byName(F.credit.name)).availableLimit, F.credit.limit);
        assert.equal((await byName(F.overLimit.name)).availableLimit, 0);
    });

    it("última atividade ignora o par estornado", async () => {
        assert.equal((await byName(F.idle.name)).lastActivityAt, null);
        assert.equal((await byName(F.reversedOnly.name)).lastActivityAt, null);
    });

    it("busca, paginação e arquivados, só do contexto", async () => {
        const page = await queries.listCardsByContextId(contextId, { page: 2, pageSize: 2 }, { search: "fixture cartão" });
        assert.equal(page.total, 5);
        assert.deepEqual(page.data.map((card) => card.name), [F.overLimit.name, F.idle.name]);

        const archived = await queries.listCardsByContextId(contextId, { page: 1, pageSize: 10 }, { archivedOnly: true });
        assert.deepEqual(archived.data.map((card) => card.name), [F.archived.name]);

        const names = (await queries.listCardOptions(contextId)).map((card) => card.name);
        assert.ok(!names.includes(F.otherContext.name));
    });
});
