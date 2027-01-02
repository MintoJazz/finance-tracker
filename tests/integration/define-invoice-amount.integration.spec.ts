import { afterAll, describe, expect, it, vi } from "vitest";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindCycleQueries } from "@/domain/cycles/infra/instances";
import { buildLedgerEntry } from "@/domain/movements/core/build-ledger-entry";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { makeGetCardCycleDetail } from "@/features/card-profile/use-cases/get-card-cycle-detail.use-case";
import { makeCreateCard } from "@/features/create-card/use-cases/create-card.use-case";
import { makeClearInvoiceAmount, makeDefineInvoiceAmount } from "@/features/define-invoice-amount/use-cases/define-invoice-amount.use-case";
import { bindItemizeInvoices } from "@/features/define-invoice-amount/factory";
import { makeExecuteOperation } from "@/features/record-operation/use-cases/execute-operation.use-case";
import { makeNodeHandlers, type NodePorts } from "@/features/record-operation/use-cases/node-handlers";
import { makeCreateInstallment } from "@/features/create-installment/use-cases/create-installment.use-case";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import { bindCyclePeriodFetcher } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindWalletRepository } from "@/domain/wallets/infra/instances";
import { bindLoadCycleToPay } from "@/features/pay-cycle/factory";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";

/** O valor definido de uma fatura no razão de verdade (`DIR-DOM-044`). */

vi.mock("server-only", () => ({}));
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}

async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-define-invoice-amount" } });
    const session = { contextId, partyId: 1 };
    const balance = async (name: string, balanceType: "WALLET" | "CATEGORY") => (await tx.balance.create({ data: { contextId, name, balanceType } })).id;
    const [wallet, category] = [await balance("Carteira", "WALLET"), await balance("Casa", "CATEGORY")];
    const findSpaceAccess = async () => ({ canManageBalances: true, canViewBalances: true });
    const cards = bindCardRepository(tx);
    const movements = bindMovementRepository(tx);
    const card = await makeCreateCard({ findSpaceAccess, create: cards.create })(session, { name: "Itaú", limit: 500_000, closingDay: 10, dueDay: 17 });
    if (!card.success) throw new Error(card.error);
    const cardId = card.data.id;

    const ports = { ...movements, lockBalance: movements.lockBalance, listLiveEntries: movements.listLiveEntries, createEntry: movements.createEntry, createReversal: movements.createReversal, findCard: cards.findByIdAndContextId, loadCycle: bindLoadCycleToPay(tx) };
    const deps = { findSpaceAccess, runInTransaction: <T>(work: (client: typeof ports) => Promise<T>) => work(ports) };
    const detailOf = makeGetCardCycleDetail({ findSpaceAccess, ...bindCycleQueries(tx), listLiveEntries: movements.listLiveEntries });
    const detail = async (range?: { from: string; to: string }) => {
        const result = await detailOf(session, { cardId, range });
        if (!result.success) throw new Error(result.error);
        return result.data;
    };
    // A fatura passada, anterior ao cadastro do cartão.
    const range = (await detail()).prev;
    if (!range) throw new Error("sem fatura anterior");
    const subcategory = (await tx.balance.create({ data: { contextId, name: "Mercado", balanceType: "CATEGORY", parentId: category } })).id;
    const classification = { categoryId: category, newCategory: null, subcategoryId: subcategory, newSubcategory: null };
    const shared = {
        findWallet: bindWalletRepository(tx).findByIdAndContextId,
        findCard: cards.findByIdAndContextId,
        resolveSubcategoryId: bindCategoryRepository(tx).resolveSubcategoryId,
        saveSettlementRule: bindAgreementRepository(tx).saveSettlementRule,
        itemizeInvoices: bindItemizeInvoices(tx),
    };
    const findPeriod = bindCyclePeriodFetcher(tx).findPeriod;
    const nodePorts = { ...shared, createEntry: movements.createEntry, findCyclePeriod: (_: number, id: number, date: string) => findPeriod(id, date) } as unknown as NodePorts;
    const execute = makeExecuteOperation({ findSpaceAccess, runInTransaction: (work) => work(makeNodeHandlers(nodePorts)) });
    const install = makeCreateInstallment({ findSpaceAccess, runInTransaction: (work) => work({ ...shared, findCyclePeriod: findPeriod, create: bindInstallmentRepository(tx).create }) });
    const post = (type: "TRANSFER" | "SETTLEMENT", outOf: number, into: number, amount: number) =>
        movements.createEntry(contextId, buildLedgerEntry({ type, outOf, into, amount, description: type, dueDate: range.to, competenceDate: range.to }));

    return {
        tx, cardId, range,
        detail: () => detail(range),
        /** A compra pela operação, com "Já está no total da fatura". */
        itemize: (amount: number) =>
            execute(session, {
                nature: "PAY", ...classification, base: { accountId: cardId, accountKind: "CREDIT", amount, dueDate: range.to, description: "Mercado" }, intents: { ALREADY_IN_INVOICE_TOTAL: {} },
            }),
        install: (totalAmount: number) =>
            install(session, { name: "Sofá", totalAmount, totalInstallments: 2, purchaseDate: range.from, paymentMethod: { id: cardId, kind: "CREDIT" }, ...classification, inInvoiceTotal: true }),
        buy: (amount: number) => post("TRANSFER", cardId, category, amount),
        pay: (amount: number) => post("SETTLEMENT", wallet, cardId, amount),
        define: (amount: number, from = range.from) => makeDefineInvoiceAmount(deps)(session, { cardId, from, amount }),
        clear: () => makeClearInvoiceAmount(deps)(session, { cardId, from: range.from }),
        debt: async () => 0 - ((await tx.movement.aggregate({ where: { balanceId: cardId }, _sum: { amount: true } }))._sum.amount ?? 0),
        next: async () => (await detail()).next,
    };
}

const inWorld = (work: (world: Awaited<ReturnType<typeof setup>>) => Promise<void>) => async () => {
    try {
        await prisma.$transaction(
            async (tx) => {
                await work(await setup(tx));
                throw new Rollback();
            },
            { timeout: 60_000 },
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    }
};

describe("valor definido da fatura", () => {
    it("completa o que foi lançado, conta no limite e compra nova soma ao total", inWorld(async (world) => {
        await world.buy(30_000);
        expect(await world.define(100_000)).toMatchObject({ success: true });
        expect(await world.detail()).toMatchObject({ totalAmount: 100_000, remainingAmount: 100_000, unitemizedAmount: 70_000, canDefineAmount: true });
        expect(await world.debt()).toBe(100_000);

        await world.buy(20_000);
        expect(await world.detail()).toMatchObject({ totalAmount: 120_000, unitemizedAmount: 70_000 });
        await world.define(100_000);
        expect(await world.detail()).toMatchObject({ totalAmount: 100_000, unitemizedAmount: 50_000 });
        expect(await world.debt()).toBe(100_000);
    }));

    it("vale na fatura sem nenhum lançamento, que passa a ter o que pagar", inWorld(async (world) => {
        await world.define(45_000);
        expect(await world.detail()).toMatchObject({ totalAmount: 45_000, remainingAmount: 45_000, unitemizedAmount: 45_000 });
    }));

    it("fatura paga volta a ter restante quando o total sobe, e não desce do que foi pago", inWorld(async (world) => {
        await world.buy(30_000);
        await world.pay(30_000);
        expect(await world.detail()).toMatchObject({ status: "PAID" });
        await world.define(40_000);
        expect(await world.detail()).toMatchObject({ totalAmount: 40_000, paidAmount: 30_000, remainingAmount: 10_000 });
        expect(await world.define(20_000)).toMatchObject({ success: false, error: expect.stringMatching(/Já foram pagos/) });
    }));

    it("total menor que o lançado e quitado fica Pago", inWorld(async (world) => {
        await world.buy(30_000);
        await world.define(25_000);
        await world.pay(25_000);
        expect(await world.detail()).toMatchObject({ status: "PAID", totalAmount: 25_000, remainingAmount: 0, unitemizedAmount: -5_000 });
    }));

    it("remover volta à soma dos lançamentos", inWorld(async (world) => {
        await world.buy(30_000);
        await world.define(100_000);
        expect(await world.clear()).toMatchObject({ success: true });
        expect(await world.detail()).toMatchObject({ totalAmount: 30_000, unitemizedAmount: null });
        expect(await world.debt()).toBe(30_000);
    }));

    it("compra que já está no total sai do não detalhado, sem mudar o total nem a dívida, até zerar", inWorld(async (world) => {
        await world.define(100_000);
        expect(await world.itemize(30_000)).toMatchObject({ success: true });
        expect(await world.detail()).toMatchObject({ totalAmount: 100_000, unitemizedAmount: 70_000 });
        expect(await world.debt()).toBe(100_000);

        expect(await world.itemize(70_001)).toMatchObject({ success: false, error: expect.stringMatching(/só tem/) });
        expect(await world.itemize(70_000)).toMatchObject({ success: true });
        expect(await world.detail()).toMatchObject({ totalAmount: 100_000, unitemizedAmount: null });
        expect(await world.debt()).toBe(100_000);
        expect(await world.itemize(1)).toMatchObject({ success: false, error: expect.stringMatching(/não tem valor não detalhado/) });
    }));

    it("na fatura já paga, detalhar não reabre nada", inWorld(async (world) => {
        await world.define(50_000);
        await world.pay(50_000);
        await world.itemize(20_000);
        expect(await world.detail()).toMatchObject({ status: "PAID", totalAmount: 50_000, remainingAmount: 0, unitemizedAmount: 30_000 });
    }));

    it("parcelamento: a parcela da fatura definida sai dela, e a seguinte soma à próxima", inWorld(async (world) => {
        await world.define(100_000);
        expect(await world.install(60_000)).toMatchObject({ success: true });
        expect(await world.detail()).toMatchObject({ totalAmount: 100_000, unitemizedAmount: 70_000 });
        expect(await world.debt()).toBe(130_000);
    }));
});
