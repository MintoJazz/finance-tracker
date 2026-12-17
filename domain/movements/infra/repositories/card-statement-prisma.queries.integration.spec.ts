/** Integração contra o banco semeado com `statement-fixtures` (DIR-TEST-003). */
import assert from "node:assert/strict";
import { beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    STATEMENT_FIXTURE_USERS as USERS,
    STATEMENT_FIXTURES as F,
} from "@/prisma/seed/presets/statement-fixtures.preset";
import { makeCardStatementQueries } from "../instances";

// O período real é de `cycles` (DIR-ARQ-024); um fixo prova a injeção.
const PERIOD = { from: "2026-02-21", to: "2026-03-20" };
const queries = makeCardStatementQueries({ lookup: async () => () => PERIOD });
const e = F.entries;
const ALL = [e.cession, e.invoice, e.purchase].map((entry) => entry.description);

describe("CardStatementPrismaQueries", () => {
    let cardId: number;

    beforeAll(async () => {
        const card = await prisma.balance.findFirst({
            where: {
                name: F.card,
                financialContext: { members: { some: { party: { auth: { email: USERS.owner.email } } } } },
            },
        });
        assert.ok(card, "Fixtures de extrato ausentes: npm run db:seed:reset");
        cardId = card.id;
    });

    const titles = async (filter = {}) =>
        (await queries.list(cardId, { page: 1, pageSize: 50 }, filter)).data.map((item) => item.title);

    it("lista a fatura do mais recente ao mais antigo", async () => {
        assert.deepEqual(await titles(), ALL);
    });

    it("filtra por período de competência e direção", async () => {
        assert.deepEqual(await titles({ from: "2026-03-05", to: "2026-03-05" }), [e.purchase.description]);
        assert.deepEqual(await titles({ direction: "CREDIT" }), [e.invoice.description]);
        assert.deepEqual(await titles({ direction: "DEBIT" }), [e.cession.description, e.purchase.description]);
    });

    it("filtra por tipo na perspectiva do cartão", async () => {
        assert.deepEqual(await titles({ types: ["PURCHASE"] }), [e.purchase.description]);
        assert.deepEqual(await titles({ types: ["SETTLEMENT"] }), [e.invoice.description]);
        assert.deepEqual(await titles({ types: ["TRANSFER"] }), [e.cession.description]);
    });
});
