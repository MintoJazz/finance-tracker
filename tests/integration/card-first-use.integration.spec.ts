import { addDays, addMonths, setDate, subMonths } from "date-fns";
import { afterAll, describe, expect, it, vi } from "vitest";
import { bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import { bindCategoryRepository } from "@/domain/categories/infra/instances";
import { bindCyclePeriodFetcher, bindCycleQueries } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { bindWalletRepository } from "@/domain/wallets/infra/instances";
import { makeGetCardCycleDetail } from "@/features/card-profile/use-cases/get-card-cycle-detail.use-case";
import { makeCloseInstallment } from "@/features/close-installment/use-cases/close-installment.use-case";
import { makeCreateCard } from "@/features/create-card/use-cases/create-card.use-case";
import { makeCreateInstallment } from "@/features/create-installment/use-cases/create-installment.use-case";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import { makeDiscardInstallment } from "@/features/discard-installment/use-cases/discard-installment.use-case";
import { makeGetCardInvoices } from "@/features/card-invoices/use-cases/get-card-invoices.use-case";
import { toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";

/** Primeiro uso: cartão cadastrado hoje e compra parcelada que começou antes dele (`DIR-DOM-043`). */

vi.mock("server-only", () => ({}));
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}
const today = new Date();
/** O fechamento foi ontem: a fatura da 1ª parcela já está fechada, e a do cartão começa hoje. */
const closing = addDays(today, -1);
const firstDate = toCivilString(setDate(subMonths(closing, 1), Math.min(closing.getDate() + 1, 28)));

async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-card-first-use" } });
    const session = { contextId, partyId: 1 };
    const balance = async (name: string, balanceType: "WALLET" | "CATEGORY", parentId?: number) =>
        (await tx.balance.create({ data: { contextId, name, balanceType, parentId } })).id;
    const wallet = await balance("Carteira", "WALLET");
    const categoryId = await balance("Casa", "CATEGORY");
    const subcategoryId = await balance("Eletro", "CATEGORY", categoryId);

    const agreements = bindAgreementRepository(tx);
    const cards = bindCardRepository(tx);
    const ports = {
        ...bindInstallmentRepository(tx),
        ...agreements,
        lockBalance: bindMovementRepository(tx).lockBalance,
        findWallet: bindWalletRepository(tx).findByIdAndContextId,
        findCyclePeriod: bindCyclePeriodFetcher(tx).findPeriod,
        findCard: cards.findByIdAndContextId,
        itemizeInvoices: async () => {},
        resolveSubcategoryId: bindCategoryRepository(tx).resolveSubcategoryId,
    };
    const findSpaceAccess = async () => ({ canManageBalances: true, canViewBalances: true });
    const deps = { findSpaceAccess, runInTransaction: <T>(work: (client: typeof ports) => Promise<T>) => work(ports) };

    const card = await makeCreateCard({ findSpaceAccess, create: cards.create })(session, { name: "Itaú", limit: 100_000, closingDay: closing.getDate(), dueDay: 28 });
    if (!card.success) throw new Error(card.error);
    const cardId = card.data.id;

    return {
        tx, contextId, cardId, wallet,
        createInstallment: async (overrides: Partial<InstallmentFormValues> = {}) => {
            const result = await makeCreateInstallment(deps)(session, {
                name: "Sofá", totalAmount: 4_000, totalInstallments: 4, purchaseDate: firstDate, paymentMethod: { id: cardId, kind: "CREDIT" },
                categoryId, newCategory: null, subcategoryId, newSubcategory: null, ...overrides,
            });
            if (!result.success) throw new Error(result.error);
            return result.data.id;
        },
        invoices: (offset: number) => makeGetCardInvoices({ findSpaceAccess, ...bindCycleQueries(tx) })(session, { cardId, offset }),
        parcels: (id: number) => ports.listParcelsStatus(id, contextId),
        invoice: (range: { from: string; to: string }) => makeGetCardCycleDetail({ findSpaceAccess, ...bindCycleQueries(tx), listLiveEntries: bindMovementRepository(tx).listLiveEntries })(session, { cardId, range }),
        close: (id: number) => makeCloseInstallment(deps)(session, { id }),
        discard: (id: number) => makeDiscardInstallment(deps)(session, { id }),
        used: async () => 0 - ((await tx.movement.aggregate({ where: { balanceId: cardId }, _sum: { amount: true } }))._sum.amount ?? 0),
    };
}
type World = Awaited<ReturnType<typeof setup>>;

const inWorld = (work: (world: World) => Promise<void>) => async () => {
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

const windowOf = ({ windowFrom, windowTo }: { windowFrom: string; windowTo: string }) => ({ from: windowFrom, to: windowTo });

describe("cartão cadastrado hoje com compra anterior", () => {
    it("toda parcela tem uma fatura que abre e mostra o valor dela", inWorld(async (world) => {
        const parcels = await world.parcels(await world.createInstallment());
        expect(parcels).toHaveLength(4);
        expect(parcels[0].isConsolidated).toBe(true);
        for (const parcel of parcels) {
            expect(await world.invoice(windowOf(parcel))).toMatchObject({ success: true, data: { totalAmount: 1_000, remainingAmount: 1_000 } });
        }
    }));

    it("volta quantos meses quiser, com faturas vazias que não são atraso, e o seletor mostra as mesmas", inWorld(async (world) => {
        let range = windowOf((await world.parcels(await world.createInstallment()))[0]);
        for (let month = 0; month < 30; month++) {
            const result = await world.invoice(range);
            if (!result.success || !result.data.prev) throw new Error(`parou em ${range.from}`);
            if (month > 0) expect(result.data).toMatchObject({ totalAmount: 0, isOverdue: false });
            range = result.data.prev;
        }
        const invoices = await world.invoices(-2);
        expect(invoices.success && invoices.data.invoices).toHaveLength(12);
    }));

    it("a 1ª parcela cai na fatura escolhida, antes ou depois da compra, e as outras nas seguintes, uma em cada", inWorld(async (world) => {
        const list = await world.invoices(1);
        if (!list.success) throw new Error(list.error);
        const invoices = list.data.invoices;
        for (const purchaseDate of [firstDate, `${firstDate.slice(0, 4)}-01-31`]) {
            const { from, to, dueDate, title } = invoices[3];
            const parcels = await world.parcels(await world.createInstallment({ purchaseDate, firstInvoice: { cardId: world.cardId, from, dueDate: dueDate ?? to, label: title } }));
            expect(parcels.map(windowOf)).toEqual(invoices.slice(3, 7).map((invoice) => ({ from: invoice.from, to: invoice.to })));
        }
    }));

    it("a compra do dia 31 põe uma parcela em cada fatura", inWorld(async (world) => {
        await world.tx.cycleRule.updateMany({ where: { agreementId: world.cardId }, data: { closingDay: 30, dueDay: 10 } });
        const parcels = await world.parcels(await world.createInstallment({ purchaseDate: "2027-01-31" }));
        expect(new Set(parcels.map(({ windowFrom }) => windowFrom)).size).toBe(4);
        expect(await world.used()).toBe(4_000);
    }));

    it("o cadastro errado, mesmo já encerrado com a fatura fechada sobrando, sai com Excluir e devolve o limite", inWorld(async (world) => {
        const id = await world.createInstallment();
        expect(await world.close(id)).toMatchObject({ success: true, data: { keptCount: 1, cancelledCount: 3 } });
        expect(await world.used()).toBe(1_000);

        expect(await world.discard(id)).toMatchObject({ success: true });
        expect([await world.parcels(id), await world.used()]).toEqual([[], 0]);
        expect(await world.tx.balance.findUnique({ where: { id }, select: { removedAt: true } })).toEqual({ removedAt: expect.any(Date) });
    }));

    it("com pagamento em parte na fatura, Excluir é recusado e nada muda", inWorld(async (world) => {
        const id = await world.createInstallment();
        const date = new Date(`${(await world.parcels(id))[0].windowTo}T12:00:00Z`);
        await world.tx.entry.create({
            data: {
                type: "SETTLEMENT", description: "Fatura", dueDate: addMonths(date, 1), competanceDate: date,
                movements: { create: [{ balanceId: world.wallet, amount: -100, direction: "DEBIT" }, { balanceId: world.cardId, amount: 100, direction: "CREDIT" }] },
            },
        });
        expect(await world.discard(id)).toMatchObject({ success: false });
        expect(await world.parcels(id)).toHaveLength(4);
        expect(await world.used()).toBe(3_900);
    }));
});
