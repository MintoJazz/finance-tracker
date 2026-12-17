/** Integração contra o banco semeado com `statement-fixtures` (DIR-TEST-003). */
import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import { cyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { prisma } from "@/lib/server/prisma";
import {
    STATEMENT_FIXTURE_USERS as USERS,
    STATEMENT_FIXTURES as F,
} from "@/prisma/seed/presets/statement-fixtures.preset";
import { MovementStatementFetcher } from "../fetchers/movement-statement.fetcher";
import { CardStatementPrismaQueries } from "./card-statement-prisma.queries";

const queries = new CardStatementPrismaQueries(new MovementStatementFetcher(), cyclePeriodFetcher);
const e = F.entries;
const ALL = [e.cession, e.invoice, e.purchase].map((entry) => entry.description);

describe("CardStatementPrismaQueries", () => {
    let cardId: number;

    before(async () => {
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
