import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { prisma } from "@/lib/server/prisma";
import { WalletSummarySchema } from "@/modules/wallets/models/wallet.schema";
import { WalletPrismaQueries } from "./wallet-prisma.queries";

describe("WalletPrismaQueries", () => {
    const queries = new WalletPrismaQueries();
    after(() => prisma.$disconnect());

    it("lista, seletor e busca por ID devolvem o mesmo item (DIR-ARQ-015)", async () => {
        const row = await prisma.balance.findFirst({
            where: { balanceType: "WALLET", removedAt: null },
        });
        assert.ok(row, "o seed precisa ter uma carteira");

        const byId = await queries.findWalletById(row.id, row.contextId);
        const active = await queries.listActiveWallets(row.contextId);
        const page = await queries.listWalletsByContextId(row.contextId, { page: 1, pageSize: 200 });

        assert.ok(WalletSummarySchema.safeParse(byId).success);
        assert.deepEqual(active.find((item) => item.id === row.id), byId);
        assert.deepEqual(page.data, active);
    });

    it("busca por ID inclui arquivada, marcada como tal, e as listas não (DIR-ARQ-010)", async () => {
        const archived = await prisma.balance.findFirst({
            where: { balanceType: "WALLET", removedAt: { not: null } },
        });
        assert.ok(archived, "o seed precisa ter uma carteira arquivada");

        const byId = await queries.findWalletById(archived.id, archived.contextId);
        const details = await queries.findWalletDetailsById(archived.id, archived.contextId);
        const active = await queries.listActiveWallets(archived.contextId);

        assert.equal(byId?.isArchived, true);
        assert.equal(details?.isArchived, true);
        assert.ok(!active.some((item) => item.id === archived.id));
    });

    it("não devolve uma carteira de outro contexto", async () => {
        const row = await prisma.balance.findFirst({ where: { balanceType: "WALLET" } });
        assert.ok(row, "o seed precisa ter uma carteira");

        assert.equal(await queries.findWalletById(row.id, -1), null);
    });

    it("reserva não é carteira: não aparece na lista nem por ID (DIR-DOM-012)", async () => {
        const reserve = await prisma.balance.findFirst({ where: { balanceType: "RESERVE" } });
        assert.ok(reserve, "o seed precisa ter uma reserva");

        const active = await queries.listActiveWallets(reserve.contextId);

        assert.equal(await queries.findWalletById(reserve.id, reserve.contextId), null);
        assert.ok(!active.some((item) => item.id === reserve.id));
    });
});
