import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "@/lib/server/prisma";
import { CardSummarySchema } from "@/modules/cards/models/card.schema";
import { CardPrismaQueries } from "./card-prisma.queries";

describe("CardPrismaQueries", () => {
    const queries = new CardPrismaQueries();
    after(() => prisma.$disconnect());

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
