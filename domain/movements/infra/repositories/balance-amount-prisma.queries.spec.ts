/** Integração contra o banco semeado (DIR-TEST-003). */
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    WALLET_FIXTURE_USERS,
    WALLET_FIXTURES,
} from "@/prisma/seed/presets/wallet-fixtures.preset";
import { balanceAmountQueries as amountQueries } from "../instances";

describe("BalanceAmountPrismaQueries (DIR-DB-025, DIR-DB-049)", () => {
    afterAll(() => prisma.$disconnect());

    it("retorna Map vazio se array de balanceIds estiver vazio", async () => {
        const result = await amountQueries.sumByBalance([]);
        expect(result.size).toBe(0);
    });

    it("retorna 0 para balanceIds inexistentes ou sem movimentos", async () => {
        const nonExistentId = 99999999;
        const result = await amountQueries.sumByBalance([nonExistentId]);
        expect(result.get(nonExistentId)).toBe(0);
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

        if (!wallet) throw new Error("O banco de teste precisa de uma carteira com lançamentos (npm run db:seed)");

        const result = await amountQueries.sumByBalance([wallet.id]);
        expect(result.has(wallet.id)).toBe(true);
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

        expect(amount).toBe(expected);
    });

    it("fixtures de carteira: saldo com sinal; estornado e sem lançamentos valem 0", async () => {
        const fixtures = Object.values(WALLET_FIXTURES);
        const emails = Object.values(WALLET_FIXTURE_USERS).map((user) => user.email);
        const members = await prisma.contextMember.findMany({
            where: { party: { auth: { email: { in: emails } } } },
            select: { contextId: true },
        });
        const rows = await prisma.balance.findMany({
            where: {
                contextId: { in: members.map((member) => member.contextId) },
                name: { in: fixtures.map((f) => f.name) },
            },
            select: { id: true, name: true },
        });
        const result = await amountQueries.sumByBalance(rows.map((row) => row.id));

        for (const fixture of fixtures) {
            const row = rows.find((r) => r.name === fixture.name);
            if (!row) throw new Error(`fixture "${fixture.name}" não existe: rode npm run db:seed:reset`);
            expect(result.get(row.id), fixture.name).toBe("amount" in fixture ? fixture.amount : 0);
        }
    });
});
