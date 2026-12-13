import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BalanceAmountPrismaQueries } from "./balance-amount-prisma.queries";
import { prisma } from "@/lib/server/prisma";

describe("BalanceAmountPrismaQueries (DIR-DB-025, DIR-DB-049)", () => {
    const amountQueries = new BalanceAmountPrismaQueries();

    it("retorna Map vazio se array de balanceIds estiver vazio", async () => {
        const result = await amountQueries.sumByBalance([]);
        assert.equal(result.size, 0);
    });

    it("retorna 0 para balanceIds inexistentes ou sem movimentos", async () => {
        const nonExistentId = 99999999;
        const result = await amountQueries.sumByBalance([nonExistentId]);
        assert.equal(result.get(nonExistentId), 0);
    });

    it("soma igual aos lançamentos não estornados da conta", async () => {
        // Busca uma carteira real com movimentos
        const wallet = await prisma.balance.findFirst({
            where: {
                balanceType: "WALLET",
                movements: { some: {} },
            },
            select: { id: true },
        });

        assert.ok(wallet, "O banco de teste precisa de uma carteira com lançamentos (npm run db:seed)");

        const result = await amountQueries.sumByBalance([wallet.id]);
        assert.ok(result.has(wallet.id));
        const amount = result.get(wallet.id)!;

        // Valida contra soma manual direta do banco
        const manualMovements = await prisma.movement.findMany({
            where: {
                balanceId: wallet.id,
                entry: { reversedBy: null, reversesEntryId: null },
            },
            select: { amount: true },
        });
        const expected = manualMovements.reduce((acc, m) => acc + m.amount, 0);

        assert.equal(amount, expected);
    });
});

