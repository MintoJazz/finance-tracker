import assert from "node:assert/strict";
import { beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    INSTALLMENT_FIXTURE_USERS as USERS,
    INSTALLMENT_FIXTURES as F,
} from "@/prisma/seed/presets/installment-fixtures.preset";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { makeInstallmentQueries } from "@/domain/installments/infra/instances";

/** Integração com as fixtures de `installment-fixtures` (`npm run db:seed:reset`). */
describe("InstallmentPrismaQueries - Integração com Banco", () => {
    const queries = makeInstallmentQueries({ toSubcategoryOption });
    let contextId = 0;

    beforeAll(async () => {
        const context = await prisma.financialContext.findFirstOrThrow({
            where: { name: USERS.owner.defaultContextName },
        });
        contextId = context.id;
    });

    const names = async (filter?: Parameters<typeof queries.listInstallments>[2]) =>
        (await queries.listInstallments(contextId, { page: 1, pageSize: 100 }, filter)).data.map((item) => item.name);

    const byName = async (name: string) => {
        const balance = await prisma.balance.findFirstOrThrow({ where: { contextId, name } });
        const item = await queries.findInstallmentById(balance.id, contextId);
        assert.ok(item);
        return item;
    };

    it("lista os não arquivados do contexto, por próximo vencimento", async () => {
        assert.deepEqual(await names(), [
            F.overdue.name,
            F.invoice.name,
            F.partial.name,
            F.cardChanged.name,
            F.paid.name,
        ]);
    });

    it("pagina no banco, com o total de todas as páginas", async () => {
        const page = await queries.listInstallments(contextId, { page: 2, pageSize: 2 });
        assert.deepEqual(page.data.map((item) => item.name), [F.partial.name, F.cardChanged.name]);
        assert.deepEqual([page.total, page.pageIndex, page.pageSize, page.pageCount], [5, 1, 2, 3]);
    });

    it("o total sem filtro ignora busca, tipo e situação", async () => {
        const page = await queries.listInstallments(
            contextId,
            { page: 1, pageSize: 10 },
            { status: "PAID", type: "MONTHLY", q: "quitado" },
        );
        assert.deepEqual([page.total, page.unfilteredTotal, page.pageCount], [1, 5, 1]);
    });

    it("curinga digitado na busca é texto, não filtro", async () => {
        assert.deepEqual(await names({ status: "ALL", q: "%" }), []);
        assert.deepEqual(await names({ status: "ALL", q: "_" }), []);
    });

    it("filtra por situação", async () => {
        assert.deepEqual(await names({ status: "OVERDUE" }), [F.overdue.name]);
        assert.deepEqual(await names({ status: "PAID" }), [F.paid.name]);
        assert.deepEqual(await names({ status: "ACTIVE" }), [F.invoice.name, F.partial.name, F.cardChanged.name]);
    });

    it("filtra por tipo, cartão e busca por nome ou categoria", async () => {
        assert.deepEqual(await names({ status: "ALL", type: "INVOICE" }), [F.invoice.name, F.cardChanged.name]);
        assert.deepEqual(await names({ status: "ALL", type: "MONTHLY" }), [F.overdue.name, F.partial.name, F.paid.name]);
        const card = await prisma.balance.findFirstOrThrow({ where: { contextId, name: F.card.name } });
        // O cartão do resumo é o da primeira parcela em aberto, mesmo com troca agendada adiante.
        assert.deepEqual(await names({ status: "ALL", cardId: card.id }), [F.invoice.name, F.cardChanged.name]);
        assert.deepEqual(await names({ status: "ALL", q: "  QUITADO " }), [F.paid.name]);
        assert.equal((await names({ status: "ALL", q: F.category.leaf })).length, 5);
    });

    it("mapeia tipo, somas, datas civis e referências", async () => {
        const partial = await byName(F.partial.name);
        assert.deepEqual(
            [partial.type, partial.totalAmount, partial.paidAmount, partial.paidInstallments, partial.consolidatedInstallments],
            ["MONTHLY", 6000, 2000, 1, 1]
        );
        assert.deepEqual([partial.purchaseDate, partial.nextDueDate, partial.endsAt], ["2099-01-20", "2099-02-20", "2099-03-20"]);
        assert.equal(partial.card, null);
        assert.equal(partial.category?.name, F.category.leaf);
        assert.equal(partial.category?.parentName, F.category.root);

        const changed = await byName(F.cardChanged.name);
        assert.equal(changed.type, "INVOICE");
        assert.equal(changed.card?.name, F.card.name);
    });

    it("por id, devolve o arquivado marcado e ignora outro contexto", async () => {
        const archived = await byName(F.archived.name);
        assert.equal(archived.isArchived, true);
        assert.equal(await queries.findInstallmentById(archived.id, -1), null);
    });

    it("lista as parcelas com vencimento, pago e cartão de cada uma", async () => {
        const partial = await byName(F.partial.name);
        const parcels = await queries.listInstallmentParcels(partial.id, contextId);
        assert.deepEqual(
            parcels.map((p) => [p.dueDate, p.isPaid, p.settledAmount, p.card]),
            [
                ["2099-01-20", true, 2000, null],
                ["2099-02-20", false, 0, null],
                ["2099-03-20", false, 0, null],
            ]
        );

        const changed = await byName(F.cardChanged.name);
        const invoice = await queries.listInstallmentParcels(changed.id, contextId);
        assert.deepEqual(invoice.map((p) => p.card?.name), [F.card.name, F.newCard.name]);
        // Fecha dia 3 e vence dia 10: a compra de 15/03 cai na fatura que vence em 10/04.
        assert.equal(invoice[0].dueDate, "2099-04-10");
        assert.deepEqual(await queries.listInstallmentParcels(changed.id, -1), []);
    });
});
