import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { DomainError } from "@/lib/domain-error";
import { prisma } from "@/lib/server/prisma";
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "@/prisma/seed/presets/card-fixtures.preset";
import { CardPrismaQueries } from "./card-prisma.queries";
import { CardPrismaRepository } from "./card-prisma.repository";

async function contextOf(email: string): Promise<number> {
    const member = await prisma.contextMember.findFirstOrThrow({
        where: { party: { auth: { email } } },
    });
    return member.contextId;
}

describe("Cartão contra as fixtures", () => {
    const queries = new CardPrismaQueries();
    let contextId: number;
    before(async () => (contextId = await contextOf(USERS.owner.email)));
    after(() => prisma.$disconnect());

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

    it("editar o limite com aumento agendado é recusado sem gravar nada", async () => {
        const card = await byName(F.scheduled.name);
        await assert.rejects(
            new CardPrismaRepository().update(card.id, contextId, {
                name: "Outro nome",
                limit: card.limit + 1000,
                closingDay: card.closingDay,
                dueDay: card.dueDay,
            }),
            DomainError
        );
        assert.deepEqual(await byName(F.scheduled.name), card);
    });
});
