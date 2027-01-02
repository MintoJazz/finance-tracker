import { readFileSync } from "node:fs";
import { afterAll, describe, expect, it, vi } from "vitest";
import { bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { buildInstallmentSchedule } from "@/domain/installments/core/installment-schedule";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { makeAdjustInstallmentDeadlines } from "@/features/adjust-installment-deadlines/use-cases/adjust-installment-deadlines.use-case";
import { makeAdjustInstallmentValues } from "@/features/adjust-installment-values/use-cases/adjust-installment-values.use-case";
import { bindSettleCycle } from "@/features/pay-cycle/factory";
import { toCivilString } from "@/lib/civil-date";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { unpostInstallment } from "@/scripts/unpost-installments/convert";

/** A parcela sem cartão existe pelo contrato e só é lançada ao pagar (`DEC-045`). */

vi.mock("server-only", () => ({}));
afterAll(() => prisma.$disconnect());

class Rollback extends Error {}
const access = { findSpaceAccess: async () => ({ canViewBalances: true, canManageBalances: true }) };

async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-installment-posting" } });
    const balance = async (name: string, balanceType: "WALLET" | "CATEGORY", parentId?: number) =>
        (await tx.balance.create({ data: { contextId, name, balanceType, parentId } })).id;
    const wallet = await balance("Carteira", "WALLET");
    const category = await balance("Eletro", "CATEGORY", await balance("Casa", "CATEGORY"));

    const installments = bindInstallmentRepository(tx);
    const create = async (firstDate: string, total: number, count: number, subcategoryId: number | null = category) =>
        (await installments.create({ contextId, name: "Sofá", type: "MONTHLY", subcategoryId, cardId: null, schedule: buildInstallmentSchedule({ firstDate, total, count }) })).id;
    const parcels = (id: number) => installments.listParcelsStatus(id, contextId);
    /** O que a pessoa vê de cada parcela, sem o identificador do lançamento. */
    const visible = async (id: number) => (await parcels(id)).map((parcel) => ({ ...parcel, accrualEntryId: null }));
    const summary = async (id: number) => (await tx.$queryRaw<Record<string, unknown>[]>`SELECT * FROM vw_installment_summary WHERE "balanceId" = ${id}`)[0];

    const entry = (type: "ACCRUAL" | "SETTLEMENT", date: string, amount: number, outOf: number, into: number) =>
        tx.entry.create({
            data: {
                type, description: "Sofá", dueDate: new Date(`${date}T12:00:00Z`), competanceDate: new Date(`${date}T12:00:00Z`),
                movements: { create: [{ balanceId: outOf, amount: -amount, direction: "DEBIT" }, { balanceId: into, amount, direction: "CREDIT" }] },
            },
        });
    /** Como as parcelas nasciam antes: todas lançadas. */
    const postAll = async (id: number) => {
        for (const { refDate, amount } of await parcels(id)) await entry("ACCRUAL", refDate, amount, id, category);
    };
    const settle = (id: number, date: string, amount: number) => entry("SETTLEMENT", date, amount, wallet, id);

    const agreements = bindAgreementRepository(tx);
    const ports = { ...installments, ...pick(agreements), lockBalance: bindMovementRepository(tx).lockBalance };
    const deps = { ...access, runInTransaction: <T>(work: (client: typeof ports) => Promise<T>) => work(ports) };
    const session = { contextId, partyId: 1 };
    const adjustValues = (id: number, data: { totalInstallments: number; installmentAmount: number; totalAmount: number; editMode: "INSTALLMENT_AMOUNT" | "TOTAL_AMOUNT" }) =>
        makeAdjustInstallmentValues(deps)(session, { id, ...data });
    const adjustDeadlines = (id: number, dueDay: number) => makeAdjustInstallmentDeadlines(deps)(session, { id, dueDay });
    const convert = async (id: number) => {
        const account = (await bindAgreementQueries(tx).listAgreementAccounts(contextId)).find((found) => found.id === id)!;
        return (await unpostInstallment(tx, contextId, account)).map(({ decision }) => decision.kind);
    };
    return { tx, contextId, wallet, category, create, parcels, visible, summary, postAll, settle, adjustValues, adjustDeadlines, convert };
}
const pick = ({ findContract, saveRule, deleteRulesAfter, updateEndsAt, addAmountEntry }: ReturnType<typeof bindAgreementRepository>) => ({ findContract, saveRule, deleteRulesAfter, updateEndsAt, addAmountEntry });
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
const brief = async ({ parcels }: World, id: number) => (await parcels(id)).map(({ refDate, dueDate, amount }) => [refDate, dueDate, amount]);

describe("parcelas pelo contrato", () => {
    it("resto na última, dia 31 e vencimento trocado: mesma quantidade e mesmos valores", inWorld(async (world) => {
        const id = await world.create("2031-01-31", 10000, 3);
        const expected = [["2031-01-31", "2031-01-31", 3333], ["2031-02-28", "2031-02-28", 3333], ["2031-03-31", "2031-03-31", 3334]];
        expect(await brief(world, id)).toEqual(expected);

        expect(await world.adjustDeadlines(id, 5)).toMatchObject({ success: true });
        // O valor é o da data original: o do resto continua só na última.
        expect(await brief(world, id)).toEqual(expected.map(([ref, , amount]) => [ref, `${String(ref).slice(0, 7)}-05`, amount]));
        expect(await world.summary(id)).toMatchObject({ totalInstallments: 3, totalAmount: 10000, installmentAmount: 3333 });
        expect(await world.adjustDeadlines(id, 31)).toMatchObject({ success: true });
        expect(await brief(world, id)).toEqual(expected);
    }));

    it("vencida e sem lançamento: continua atrasada", inWorld(async ({ create, summary, parcels }) => {
        const id = await create("2026-01-10", 2000, 2);
        expect(await summary(id)).toMatchObject({ isOverdue: true, paidInstallments: 0, totalInstallments: 2 });
        expect((await parcels(id)).every(({ accrualEntryId, contractAmount }) => accrualEntryId === null && contractAmount === 1000)).toBe(true);
    }));

    it("ajustar valores sem lançar nada: muda as abertas, acrescenta e cancela pelo contrato", inWorld(async (world) => {
        const id = await world.create("2031-01-31", 9000, 3, null);
        const amounts = async () => (await world.parcels(id)).map(({ amount }) => amount);

        expect(await world.adjustValues(id, { totalInstallments: 5, installmentAmount: 2000, totalAmount: 10000, editMode: "INSTALLMENT_AMOUNT" })).toMatchObject({ success: true });
        expect(await amounts()).toEqual([2000, 2000, 2000, 2000, 2000]);
        expect((await brief(world, id)).map(([ref]) => ref)).toEqual(["2031-01-31", "2031-02-28", "2031-03-31", "2031-04-30", "2031-05-31"]);

        expect(await world.adjustValues(id, { totalInstallments: 3, installmentAmount: 2000, totalAmount: 10000, editMode: "TOTAL_AMOUNT" })).toMatchObject({ success: true });
        expect(await amounts()).toEqual([3333, 3333, 3334]);
        expect(await world.tx.entry.count({ where: { movements: { some: { balanceId: id } } } })).toBe(0);
    }));

    it("parcela paga guarda o valor dela quando as abertas mudam, e a cancelada antes de uma paga não volta", inWorld(async (world) => {
        const id = await world.create("2031-01-10", 9000, 3);
        // Paga a terceira, adiantada.
        await world.tx.entry.create({
            data: {
                type: "ACCRUAL", description: "Sofá (3/3)", dueDate: new Date("2031-03-10T12:00:00Z"), competanceDate: new Date("2031-03-10T12:00:00Z"),
                movements: { create: [{ balanceId: id, amount: -3000, direction: "DEBIT" }, { balanceId: world.category, amount: 3000, direction: "CREDIT" }] },
            },
        });
        await world.settle(id, "2031-03-10", 3000);

        expect(await world.adjustValues(id, { totalInstallments: 2, installmentAmount: 5000, totalAmount: 8000, editMode: "INSTALLMENT_AMOUNT" })).toMatchObject({ success: true });
        expect((await world.parcels(id)).map(({ refDate, amount, isPaid }) => [refDate, amount, isPaid])).toEqual([["2031-01-10", 5000, false], ["2031-03-10", 3000, true]]);
        expect(await world.summary(id)).toMatchObject({ totalInstallments: 2, totalAmount: 8000, paidInstallments: 1 });
    }));
});

describe("converter as parcelas que nasceram lançadas", () => {
    it("só as abertas perdem o lançamento, e nada do que se vê muda", inWorld(async ({ create, postAll, settle, visible, summary, convert, parcels }) => {
        const id = await create("2026-11-30", 10000, 4);
        await postAll(id);
        await settle(id, "2026-11-30", 2500);
        await settle(id, "2026-12-30", 1000);
        const before = [await visible(id), await summary(id)];

        expect(await convert(id)).toEqual(["HAS_PAYMENT", "HAS_PAYMENT", "REVERSE", "REVERSE"]);
        expect([await visible(id), await summary(id)]).toEqual(before);
        expect((await parcels(id)).map(({ accrualEntryId }) => accrualEntryId !== null)).toEqual([true, true, false, false]);
        expect(await convert(id)).toEqual(["HAS_PAYMENT", "HAS_PAYMENT", "ALREADY_OPEN", "ALREADY_OPEN"]);
    }));

    it("lançamento diferente do contrato: não mexe", inWorld(async ({ tx, create, postAll, convert, visible }) => {
        const id = await create("2031-01-10", 4000, 2);
        await postAll(id);
        await tx.agreementAmountEntry.create({ data: { agreementId: id, amount: 500, effectiveAt: new Date("2031-02-01T12:00:00Z"), reason: "Divergência" } });
        const before = await visible(id);
        expect(await convert(id)).toEqual(["REVERSE", "DIVERGES"]);
        expect((await visible(id)).map(({ amount }) => amount)).toEqual(before.map(({ amount }) => amount));
    }));
});

describe("migrações que acompanham a mudança", () => {
    const sql = (name: string) => readFileSync(`prisma/migrations/${name}/migration.sql`, "utf8");
    /** Só a parte que grava valores; a view já está criada. */
    const zeroGaps = sql("20270101210000_installments_posted_on_payment").split("DROP VIEW")[0];
    const restore = sql("20270102020000_restore_unposted_installment_amounts");

    it("o parcelamento que nasceu sem lançamento recupera os valores; a parcela cancelada continua cancelada", inWorld(async ({ tx, create, postAll, parcels, settle }) => {
        const unposted = await create("2031-01-31", 10000, 3);
        const cancelled = await create("2031-01-10", 9000, 3);
        await postAll(cancelled);
        await settle(cancelled, "2031-03-10", 3000);
        // Cancela a segunda, como antes da mudança: só o lançamento é estornado.
        const second = (await parcels(cancelled))[1].accrualEntryId!;
        const { contextId } = await tx.balance.findUniqueOrThrow({ where: { id: cancelled } });
        await bindMovementRepository(tx).createReversal(contextId, second);
        const amounts = async (id: number) => (await parcels(id)).map(({ amount }) => amount);

        await tx.$executeRawUnsafe(zeroGaps);
        expect(await amounts(unposted)).toEqual([]);
        await tx.$executeRawUnsafe(restore);
        expect(await amounts(unposted)).toEqual([3333, 3333, 3334]);
        expect((await parcels(cancelled)).map(({ refDate }) => refDate)).toEqual(["2031-01-10", "2031-03-10"]);
    }));
});

describe("dois pagamentos ao mesmo tempo", () => {
    it("um só é gravado, com uma conta e uma categoria", async () => {
        const world = await prisma.$transaction(setup);
        const { contextId, category, wallet } = world;
        try {
            const schedule = buildInstallmentSchedule({ firstDate: "2026-12-07", total: 4000, count: 2 });
            const { id } = await bindInstallmentRepository(prisma).create({ contextId, name: "Sofá", type: "MONTHLY", subcategoryId: null, cardId: null, schedule });
            const pay = () =>
                prisma.$transaction((tx) =>
                    bindSettleCycle(tx)(contextId, {
                        cycle: { type: "INSTALLMENT", id, from: "2026-12-01" }, remaining: 2000, total: 2000, amount: 2000, paidOn: toCivilString(new Date()),
                        payer: { kind: "WALLET", id: wallet }, invoiceOn: null, categoryId: category,
                    }),
                );
            const results = await Promise.allSettled([pay(), pay()]);
            expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);

            const entries = await prisma.entry.findMany({ where: { movements: { some: { balanceId: id } } }, orderBy: { id: "asc" } });
            expect(entries.map(({ type }) => type)).toEqual(["ACCRUAL", "SETTLEMENT"]);
            expect(await prisma.balance.findUnique({ where: { id } })).toMatchObject({ parentId: category });
        } finally {
            // Foi gravado de verdade, para as duas transações se enxergarem.
            await prisma.entry.deleteMany({ where: { movements: { some: { balance: { contextId } } } } });
            const ofContext = { agreement: { balance: { contextId } } };
            await prisma.agreementAmountEntry.deleteMany({ where: ofContext });
            await prisma.cycleRule.deleteMany({ where: ofContext });
            await prisma.agreement.deleteMany({ where: { balance: { contextId } } });
            await prisma.balance.updateMany({ where: { contextId }, data: { parentId: null } });
            await prisma.balance.deleteMany({ where: { contextId } });
            await prisma.financialContext.delete({ where: { id: contextId } });
        }
    });
});
