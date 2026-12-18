import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import { MovementStatementPrismaFetcher } from "./movement-statement-prisma.fetcher";
import {
    STATEMENT_FIXTURE_USERS as USERS,
    STATEMENT_FIXTURES as F,
} from "@/prisma/seed/presets/statement-fixtures.preset";
import { WALLET_STATEMENT_SEARCH } from "./wallet-statement-prisma.queries";

describe("MovementStatementPrismaFetcher - cobrança entre espaços (DIR-DB-003)", () => {
    it("traz só as pernas do espaço da conta exibida", async () => {
        const receipt = await prisma.movement.findFirst({
            where: {
                entry: { description: F.entries.claimReceipt.description },
                balance: {
                    balanceType: "WALLET",
                    financialContext: {
                        members: { some: { party: { auth: { email: USERS.owner.email } } } },
                    },
                },
            },
            select: { balanceId: true, balance: { select: { contextId: true } } },
        });
        assert.ok(receipt, "O banco de teste precisa de uma cobrança recebida (npm run db:seed:reset)");

        const { rows } = await new MovementStatementPrismaFetcher().fetch(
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
