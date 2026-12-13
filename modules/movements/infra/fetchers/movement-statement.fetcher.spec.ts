import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { prisma } from "@/lib/server/prisma";
import { MovementStatementFetcher } from "./movement-statement.fetcher";
import { WALLET_STATEMENT_SEARCH } from "../repositories/wallet-statement-prisma.queries";

describe("MovementStatementFetcher - cobrança entre espaços (DIR-DB-003)", () => {
    it("traz só as pernas do espaço da conta exibida", async () => {
        const receipt = await prisma.movement.findFirst({
            where: {
                balance: { balanceType: "WALLET" },
                entry: { type: "CLAIM_RECEIPT", reversedBy: null },
            },
            select: { balanceId: true, balance: { select: { contextId: true } } },
        });
        assert.ok(receipt, "O banco de teste precisa de uma cobrança recebida (npm run db:seed)");

        const { rows } = await new MovementStatementFetcher().fetch(
            receipt.balanceId,
            WALLET_STATEMENT_SEARCH,
            { page: 1, pageSize: 500 }
        );
        const legs = rows.flatMap((row) => row.entry.movements);
        const balances = await prisma.balance.findMany({
            where: { id: { in: legs.map((leg) => leg.balanceId) } },
            select: { contextId: true },
        });

        assert.ok(rows.some((row) => row.entry.type === "CLAIM_RECEIPT"));
        assert.deepEqual(
            [...new Set(balances.map((balance) => balance.contextId))],
            [receipt.balance.contextId]
        );
        // A perna do próprio espaço continua: a conta a receber
        assert.ok(legs.some((leg) => leg.balance.balanceType === "RECEIVABLE"));
    });
});
