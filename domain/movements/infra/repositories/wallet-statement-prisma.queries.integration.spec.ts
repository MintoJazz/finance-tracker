/** Integração contra o banco semeado com `statement-fixtures` (DIR-TEST-003). */
import assert from "node:assert/strict";
import { beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    STATEMENT_FIXTURE_USERS as USERS,
    STATEMENT_FIXTURES as F,
} from "@/prisma/seed/presets/statement-fixtures.preset";
import { makeWalletStatementQueries } from "../instances";

// O período real é de `cycles` (DIR-ARQ-024); um fixo prova a injeção.
const PERIOD = { from: "2026-02-21", to: "2026-03-20" };
const queries = makeWalletStatementQueries({ lookup: async () => () => PERIOD });
const e = F.entries;
const ALL = [
    e.claimReceipt,
    e.archived,
    e.invoice,
    e.transfer,
    e.split,
    e.income,
    e.adjustment,
].map((entry) => entry.description);

describe("WalletStatementPrismaQueries", () => {
    let walletId: number;

    beforeAll(async () => {
        const wallet = await prisma.balance.findFirst({
            where: {
                name: F.wallet,
                financialContext: { members: { some: { party: { auth: { email: USERS.owner.email } } } } },
            },
        });
        assert.ok(wallet, "Fixtures de extrato ausentes: npm run db:seed:reset");
        walletId = wallet.id;
    });

    const list = (filter = {}, pageSize = 50, page = 1) => queries.list(walletId, { page, pageSize }, filter);
    const titles = async (filter = {}) => (await list(filter)).data.map((item) => item.title);

    it("lista do mais recente ao mais antigo, sem estornados nem estornos", async () => {
        assert.deepEqual(await titles(), ALL);
    });

    it("inclui o estornado e o estorno quando pedido", async () => {
        const found = await titles({ includeReversed: true });
        assert.equal(found.length, ALL.length + 2);
        assert.ok(found.includes(e.reversed.description) && found.includes(e.reversal.description));
    });

    it("pagina no banco", async () => {
        const page = await list({}, 3, 2);
        assert.deepEqual(page.data.map((item) => item.title), ALL.slice(3, 6));
        assert.deepEqual([page.total, page.pageIndex, page.pageCount], [ALL.length, 1, 3]);
    });

    it("o total sem filtro ignora a busca e acompanha a inclusão de estornos", async () => {
        const filtered = await list({ q: "RATEADA" });
        assert.deepEqual([filtered.total, filtered.unfilteredTotal], [1, ALL.length]);
        const reversed = await list({ includeReversed: true });
        assert.equal(reversed.unfilteredTotal, reversed.total);
    });

    it("filtra por texto, período e direção", async () => {
        assert.deepEqual(await titles({ q: "RATEADA" }), [e.split.description]);
        assert.deepEqual(await titles({ from: "2026-03-03", to: "2026-03-04" }), [
            e.transfer.description,
            e.split.description,
        ]);
        assert.deepEqual(await titles({ direction: "CREDIT" }), [
            e.claimReceipt.description,
            e.income.description,
            e.adjustment.description,
        ]);
        assert.deepEqual(await titles({ direction: "DEBIT" }), [
            e.archived.description,
            e.invoice.description,
            e.transfer.description,
            e.split.description,
        ]);
    });

    it("filtra por tipo na perspectiva da carteira", async () => {
        assert.deepEqual(await titles({ types: ["INCOME"] }), [e.income.description]);
        assert.deepEqual(await titles({ types: ["EXPENSE"] }), [e.archived.description, e.split.description]);
        assert.deepEqual(await titles({ types: ["TRANSFER"] }), [e.transfer.description]);
        assert.deepEqual(await titles({ types: ["SETTLEMENT"] }), [e.invoice.description]);
        assert.deepEqual(await titles({ types: ["RECEIPT"] }), [e.claimReceipt.description]);
        assert.deepEqual(await titles({ types: ["ADJUSTMENT"] }), [e.adjustment.description]);
    });

    it("liga o pagamento à fatura do cartão e mantém a categoria arquivada", async () => {
        const { data } = await list();
        const [invoice] = data.filter((item) => item.title === e.invoice.description);
        assert.equal(invoice.links[0].target.name, F.card);
        assert.equal(invoice.links[0].label, "Fatura");
        assert.deepEqual(invoice.links[0].period, PERIOD);
        const [archived] = data.filter((item) => item.title === e.archived.description);
        assert.equal(archived.links[0].target.name, F.category.archived);
    });
});
