import { addMonths, setDate } from "date-fns";
import { afterAll, describe, expect, it, vi } from "vitest";
import { bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { buildInstallmentSchedule } from "@/domain/installments/core/installment-schedule";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { makeArchiveInstallment } from "@/features/archive-installment/use-cases/archive-installment.use-case";
import { makeCloseInstallment } from "@/features/close-installment/use-cases/close-installment.use-case";
import { toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";

/** Encerrar cancela o que falta e arquivar só guarda (`DEC-046`). */

vi.mock("server-only", () => ({}));
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}
/** Dia 15 do mês corrente, para o fim do mês não mudar quais parcelas já venceram. */
const now = setDate(new Date(), 15);
const today = toCivilString(now);
const monthsFromToday = (count: number) => toCivilString(addMonths(now, count));

async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-installment-close" } });
    const balance = async (name: string, balanceType: "WALLET" | "CATEGORY", parentId?: number) =>
        (await tx.balance.create({ data: { contextId, name, balanceType, parentId } })).id;
    const wallet = await balance("Carteira", "WALLET");
    const category = await balance("Eletro", "CATEGORY", await balance("Casa", "CATEGORY"));
    const card = (
        await tx.balance.create({
            data: {
                contextId, name: "Cartão", balanceType: "CREDIT",
                agreement: {
                    create: {
                        frequency: "MONTHLY", interval: 1, startsAt: new Date("2020-01-01T00:00:00Z"),
                        rules: { create: { dueDay: 15, closingDay: 5, effectiveFrom: new Date("2020-01-01T00:00:00Z") } },
                    },
                },
            },
        })
    ).id;

    const installments = bindInstallmentRepository(tx);
    const agreements = bindAgreementRepository(tx);
    const create = async (type: "MONTHLY" | "INVOICE", firstDate: string, total: number, count: number) =>
        (await installments.create({ contextId, name: "Sofá", type, subcategoryId: category, cardId: type === "INVOICE" ? card : null, schedule: buildInstallmentSchedule({ firstDate, total, count }) })).id;
    const parcels = (id: number) => installments.listParcelsStatus(id, contextId);
    const entry = (type: "ACCRUAL" | "SETTLEMENT", date: string, amount: number, outOf: number, into: number) =>
        tx.entry.create({
            data: {
                type, description: "Sofá", dueDate: new Date(`${date}T12:00:00Z`), competanceDate: new Date(`${date}T12:00:00Z`),
                movements: { create: [{ balanceId: outOf, amount: -amount, direction: "DEBIT" }, { balanceId: into, amount, direction: "CREDIT" }] },
            },
        });
    /** Lança a parcela inteira e paga `amount` dela, como o pagamento faz. */
    const pay = async (id: number, index: number, amount: number) => {
        const { refDate, amount: total } = (await parcels(id))[index];
        await entry("ACCRUAL", refDate, total, id, category);
        await entry("SETTLEMENT", refDate, amount, wallet, id);
    };

    const ports = { ...installments, ...agreements, lockBalance: bindMovementRepository(tx).lockBalance };
    const deps = { findSpaceAccess: async () => ({ canManageBalances: true }), runInTransaction: <T>(work: (client: typeof ports) => Promise<T>) => work(ports) };
    const session = { contextId, partyId: 1 };
    const sum = async (balanceId: number) => (await tx.movement.aggregate({ where: { balanceId }, _sum: { amount: true } }))._sum.amount ?? 0;
    return {
        tx, contextId, category, card, create, parcels, pay, entry, sum,
        brief: async (id: number) => (await parcels(id)).map(({ amount, isPaid }) => [amount, isPaid]),
        summary: async (id: number) => (await tx.$queryRaw<Record<string, unknown>[]>`SELECT * FROM vw_installment_summary WHERE "balanceId" = ${id}`)[0],
        close: (id: number) => makeCloseInstallment({ ...deps, now: () => now })(session, { id }),
        archive: (id: number) => makeArchiveInstallment(deps)(session, { id }),
        restore: (id: number) => agreements.restoreAccount(id, contextId),
        accounts: (includeArchived: boolean) => bindAgreementQueries(tx).listAgreementAccounts(contextId, { includeArchived }),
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

describe("encerrar sem cartão", () => {
    it("fica a paga e a paga em parte, com o valor pago; o resto some sem apagar nada", inWorld(async (world) => {
        const id = await world.create("MONTHLY", monthsFromToday(-2), 100_000, 4);
        await world.pay(id, 0, 25_000);
        await world.pay(id, 1, 10_000);
        const entries = await world.tx.entry.count();

        expect(await world.close(id)).toEqual({ success: true, data: { keptCount: 2, partialCount: 1, cancelledCount: 2, overdueCount: 0 } });
        expect(await world.brief(id)).toEqual([[25_000, true], [10_000, true]]);
        expect(await world.summary(id)).toMatchObject({ totalInstallments: 2, paidInstallments: 2, totalAmount: 35_000, paidAmount: 35_000, removedAt: null, isOverdue: false });
        expect([await world.sum(id), await world.sum(world.category)]).toEqual([0, 35_000]);
        expect(await world.tx.entry.count()).toBeGreaterThanOrEqual(entries);

        // Ficou quitado: agora dá para arquivar e trazer de volta, sem mudar nada.
        expect(await world.archive(id)).toMatchObject({ success: true });
        expect(await world.accounts(false)).not.toContainEqual(expect.objectContaining({ id }));
        expect(await world.accounts(true)).toContainEqual(expect.objectContaining({ id, isArchived: true }));
        expect(await world.brief(id)).toEqual([[25_000, true], [10_000, true]]);
        await world.restore(id);
        expect(await world.accounts(false)).toContainEqual(expect.objectContaining({ id, isArchived: false }));
    }));

    it("mês cancelado antes de um pago não volta, e a parcela antiga já lançada é estornada", inWorld(async (world) => {
        const id = await world.create("MONTHLY", monthsFromToday(1), 100_000, 4);
        const [first] = await world.parcels(id);
        await world.entry("ACCRUAL", first.refDate, first.amount, id, world.category);
        await world.pay(id, 2, 25_000);

        expect(await world.close(id)).toMatchObject({ success: true, data: { keptCount: 1, cancelledCount: 3 } });
        expect(await world.brief(id)).toEqual([[25_000, true]]);
        expect([await world.sum(id), await world.sum(world.category)]).toEqual([0, 25_000]);
    }));

    it("sem nada pago, cancela inclusive a atrasada e sai da lista, sem parcela nenhuma", inWorld(async (world) => {
        const id = await world.create("MONTHLY", monthsFromToday(-1), 30_000, 3);
        expect(await world.close(id)).toMatchObject({ success: true, data: { keptCount: 0, cancelledCount: 3, overdueCount: 1 } });
        expect(await world.parcels(id)).toEqual([]);
        expect(await world.summary(id)).toMatchObject({ totalInstallments: 0, totalAmount: 0, isOverdue: false, removedAt: expect.any(Date) });
        expect(await world.close(id)).toMatchObject({ success: false });
    }));

    it("arquivar com parcela em aberto é recusado", inWorld(async (world) => {
        const id = await world.create("MONTHLY", today, 30_000, 3);
        expect(await world.archive(id)).toMatchObject({ success: false });
    }));
});

describe("encerrar no cartão", () => {
    it("fica a de fatura fechada, e o limite das outras volta", inWorld(async (world) => {
        const id = await world.create("INVOICE", monthsFromToday(-2), 60_000, 6);
        const kept = (await world.parcels(id)).filter(({ isConsolidated }) => isConsolidated);
        expect(kept.length).toBeGreaterThan(0);
        const keptAmount = kept.reduce((total, { amount }) => total + amount, 0);
        expect(await world.sum(world.card)).toBe(-60_000);

        expect(await world.close(id)).toMatchObject({ success: true, data: { keptCount: kept.length, cancelledCount: 6 - kept.length } });
        expect((await world.parcels(id)).map(({ refDate }) => refDate)).toEqual(kept.map(({ refDate }) => refDate));
        expect([await world.sum(world.card), await world.sum(world.category)]).toEqual([-keptAmount, keptAmount]);
        expect(await world.summary(id)).toMatchObject({ totalInstallments: kept.length, totalAmount: keptAmount, removedAt: null });
    }));

    it("recusa com o cartão arquivado, sem mudar nada", inWorld(async (world) => {
        const id = await world.create("INVOICE", monthsFromToday(1), 30_000, 3);
        await world.tx.balance.update({ where: { id: world.card }, data: { removedAt: new Date() } });
        expect(await world.close(id)).toMatchObject({ success: false, error: expect.stringContaining("Desarquive o cartão") });
        expect(await world.parcels(id)).toHaveLength(3);
    }));
});
