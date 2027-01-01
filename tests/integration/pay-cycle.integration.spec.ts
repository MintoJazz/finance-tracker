import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildNewAgreement } from "@/domain/agreements/core/new-agreement";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { buildDirectEntry } from "@/domain/movements/core/build-direct-entry";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { OverdueBalancePrismaQueries } from "@/domain/movements/infra/repositories/overdue-balance-prisma.queries";
import type { SettleCycleInput } from "@/features/pay-cycle/use-cases/settle-cycle";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { bindAgreementQueries } from "@/domain/agreements/infra/instances";
import { bindCycleQueries } from "@/domain/cycles/infra/instances";
import { makeLoadCycleToPay } from "@/features/pay-cycle/use-cases/load-cycle-to-pay";
import { CARD_FIXTURE_USERS as USERS } from "@/prisma/seed/presets/card-fixtures.preset";

/** Pagar e desfazer um ciclo de ponta a ponta, num espaço novo. Cada caso SEMPRE sofre rollback. */

const holder = vi.hoisted(() => ({ tx: null as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/server/prisma")>();
    const proxied = new Proxy(actual.prisma, {
        get(target, prop) {
            if (prop === "$transaction" && holder.tx) return (work: (tx: unknown) => unknown) => work(holder.tx);
            // O acesso também é lido pela transação do teste, onde o espaço existe.
            const source = holder.tx ? (holder.tx as typeof target) : target;
            const value = Reflect.get(source, prop);
            return typeof value === "function" ? value.bind(source) : value;
        },
    });
    return { ...actual, prisma: proxied };
});

class Rollback extends Error {}
const TODAY = "2026-12-30";

let factory: typeof import("@/features/pay-cycle/factory");
let executeOperation: typeof import("@/features/record-operation/factory").executeOperation;
let partyId: number;
beforeAll(async () => {
    factory = await import("@/features/pay-cycle/factory");
    ({ executeOperation } = await import("@/features/record-operation/factory"));
    partyId = (await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email: USERS.owner.email } } } })).partyId;
});
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${TODAY}T15:00:00`) }));
afterEach(() => void vi.useRealTimers());
afterAll(() => prisma.$disconnect());

/** Espaço novo com carteira, cartão que fecha dia 25, categoria e os quatro tipos de acordo. */
async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-pay-cycle" } });
    await tx.contextMember.create({ data: { contextId, partyId, role: "OWNER", status: "ACTIVE", joinedAt: new Date() } });
    const balance = async (data: { name: string; balanceType: "WALLET" | "CATEGORY"; parentId?: number }) =>
        (await tx.balance.create({ data: { ...data, contextId }, select: { id: true } })).id;
    const wallet = await balance({ name: "Carteira", balanceType: "WALLET" });
    const root = await balance({ name: "Casa", balanceType: "CATEGORY" });
    const category = await balance({ name: "Assinaturas", balanceType: "CATEGORY", parentId: root });
    const { id: card } = await bindCardRepository(tx).create({ contextId, name: "Cartão", limit: 100000, closingDay: 25, dueDay: 2, startsOn: "2026-01-01" });

    const agreement = async (name: string, balanceType: "PAYABLE" | "RECEIVABLE", frequency: "MONTHLY" | "ONCE", startsOn: string) =>
        (
            await tx.balance.create({
                data: {
                    contextId, name, balanceType, parentId: category,
                    agreement: {
                        create: buildNewAgreement({
                            startsOn, frequency, deadlines: { closingDay: null, dueDay: 10 },
                            initialAmount: { amount: 2190, effectiveAt: new Date("2026-01-01T12:00:00"), reason: "Inicial" },
                        }),
                    },
                },
                select: { id: true },
            })
        ).id;
    const recurrence = await agreement("Streaming", "PAYABLE", "MONTHLY", "2026-01-01");
    const income = await agreement("Aluguel recebido", "RECEIVABLE", "MONTHLY", "2026-01-01");
    const once = await agreement("Dentista", "PAYABLE", "ONCE", "2026-12-10");
    const { id: installment } = await bindInstallmentRepository(tx).create({
        contextId, name: "Sofá", type: "MONTHLY", subcategoryId: category, cardId: null,
        schedule: [
            { number: 1, date: "2026-12-07", amount: 12000 },
            { number: 2, date: "2027-01-07", amount: 12000 },
        ],
    });

    const load = makeLoadCycleToPay({
        ...bindAgreementQueries(tx),
        aggregateCycles: bindCycleQueries(tx).aggregateCycles,
        listParcelsStatus: bindInstallmentRepository(tx).listParcelsStatus,
    });
    const ids = { contextId, wallet, category, card, recurrence, income, once, installment };
    const refs = {
        recurrence: { type: "RECURRENCE", id: recurrence, from: "2026-12-01" },
        income: { type: "RECURRENCE", id: income, from: "2026-12-01" },
        installment: { type: "INSTALLMENT", id: installment, from: "2026-12-01" },
        invoice: { type: "CARD_INVOICE", id: card, from: "2026-11-26" },
        nextInvoice: { type: "CARD_INVOICE", id: card, from: "2026-12-26" },
    } satisfies Record<string, CycleRef>;

    const settle = (cycle: CycleRef, patch: Partial<Omit<SettleCycleInput, "cycle">> = {}) =>
        factory.bindSettleCycle(tx)(contextId, { cycle, remaining: 0, total: 2190, amount: 2190, paidOn: TODAY, payer: { kind: "WALLET", id: wallet }, invoiceOn: null, categoryId: null, ...patch });
    const undo = (ref: CycleRef) => factory.undoCyclePayment({ contextId, partyId }, ref);
    /** O caminho da tela: o ciclo lido ao abrir vira o rascunho, e a operação grava. */
    const open = (ref: CycleRef) => factory.getCycleToPay({ contextId, partyId }, ref);
    const operate = async (ref: CycleRef, base: Record<string, unknown> = {}, slice: Record<string, unknown> = {}, draft: Record<string, unknown> = {}) => {
        const opened = await open(ref);
        if (!opened.success) throw new Error(opened.error);
        const { nature, agreement, parcel, dueDate, period, suggestedAmount, remaining, needsCategory } = opened.data;
        return executeOperation(
            { contextId, partyId },
            {
                nature,
                base: { accountId: wallet, accountKind: "WALLET", amount: suggestedAmount, dueDate: TODAY, description: "", ...base },
                kind: { key: "PAY_CYCLE", slice: { cycle: ref, remaining, total: suggestedAmount, needsCategory, preview: { agreement, parcel, dueDate, period, expected: suggestedAmount }, ...slice } },
                intents: {},
                ...draft,
            },
        );
    };
    const read = async (ref: CycleRef) => (await load(contextId, ref, new Date())).cycle;
    /** Lançamentos que valem da conta: tipo, caixa, competência e movimentos. */
    const ledger = async (balanceId: number) =>
        (
            await tx.entry.findMany({
                where: { movements: { some: { balanceId } }, reversesEntryId: null, reversedBy: { is: null } },
                include: { movements: { orderBy: { id: "asc" } } },
                orderBy: { id: "asc" },
            })
        ).map((e) => [
            e.type, e.dueDate.toISOString().slice(0, 10), e.competanceDate?.toISOString().slice(0, 10),
            ...e.movements.map((m) => [m.balanceId, m.amount]),
        ]);
    const purchase = (dueDate: string, amount: number) =>
        bindMovementRepository(tx).createEntry(contextId, buildDirectEntry({ nature: "PAY", accountId: card, counterpartId: category, amount, description: "Mercado", dueDate }));
    const overdue = () => new OverdueBalancePrismaQueries(tx).findOverdueBalanceIds(contextId, TODAY);
    return { tx, ...ids, refs, settle, open, operate, undo, read, ledger, purchase, overdue };
}
type World = Awaited<ReturnType<typeof setup>>;

const inWorld = (work: (world: World) => Promise<void>) => async () => {
    try {
        await prisma.$transaction(
            async (tx) => {
                holder.tx = tx;
                await work(await setup(tx));
                throw new Rollback();
            },
            { timeout: 60_000 },
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    } finally {
        holder.tx = null;
    }
};

describe("pagar um ciclo grava", () => {
    it("recorrência sem lançamento, na carteira: a conta e o pagamento", inWorld(async ({ settle, ledger, read, refs, recurrence, wallet, category }) => {
        await settle(refs.recurrence);
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -2190], [category, 2190]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [wallet, -2190], [recurrence, 2190]],
        ]);
        expect(await read(refs.recurrence)).toMatchObject({ hasEntries: true, remaining: 0 });
    }));

    it("recorrência sem valor definido: o valor é o informado ao pagar, vale só no ciclo, e desfazer o tira", inWorld(async ({ tx, operate, open, undo, ledger, read, refs, recurrence, wallet, category }) => {
        await tx.agreementAmountEntry.deleteMany({ where: { agreementId: recurrence } });
        expect(await open(refs.recurrence)).toMatchObject({ success: true, data: { remaining: 0, suggestedAmount: 0 } });
        expect((await operate(refs.recurrence)).success).toBe(false);

        expect((await operate(refs.recurrence, { amount: 8734 }, { total: 8734 })).success).toBe(true);
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -8734], [category, 8734]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [wallet, -8734], [recurrence, 8734]],
        ]);
        expect(await open({ ...refs.recurrence, from: "2027-01-01" })).toMatchObject({ data: { suggestedAmount: 0 } });

        expect((await undo(refs.recurrence)).success).toBe(true);
        expect(await read(refs.recurrence)).toMatchObject({ hasEntries: false, expected: 0 });
    }));

    it.each([["menor", 1900], ["maior", 2500]])("recorrência com valor, conta que veio %s: o informado quita o ciclo", (_, amount) => inWorld(async ({ operate, read, refs }) => {
        expect((await operate(refs.recurrence, { amount }, { total: amount })).success).toBe(true);
        expect(await read(refs.recurrence)).toMatchObject({ hasEntries: true, remaining: 0, expected: 2190 });
    })());

    it("recorrência no cartão: a dívida vai para a fatura da data, e o ciclo zera", inWorld(async ({ settle, ledger, read, refs, recurrence, card, category, overdue }) => {
        await settle(refs.recurrence, { paidOn: "2026-12-28", payer: { kind: "CREDIT", id: card } });
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -2190], [category, 2190]],
            ["TRANSFER", "2026-12-28", "2026-12-26", [card, -2190], [recurrence, 2190]],
        ]);
        expect(await read(refs.recurrence)).toMatchObject({ remaining: 0 });
        expect(await read(refs.nextInvoice)).toMatchObject({ hasEntries: true, remaining: 2190 });
        expect(await overdue()).not.toContain(recurrence);
    }));

    it("recorrência no cartão, com a fatura escolhida: vale ela, e não a da data", inWorld(async ({ settle, ledger, read, refs, recurrence, card, category }) => {
        await settle(refs.recurrence, { paidOn: "2026-12-03", payer: { kind: "CREDIT", id: card }, invoiceOn: "2026-12-26" });
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -2190], [category, 2190]],
            ["TRANSFER", "2026-12-03", "2026-12-26", [card, -2190], [recurrence, 2190]],
        ]);
        expect(await read(refs.nextInvoice)).toMatchObject({ hasEntries: true, remaining: 2190 });
    }));

    it("cartão que fecha antes do vencimento: o ciclo não fica em atraso", inWorld(async ({ tx, settle, refs, recurrence, card, overdue }) => {
        await tx.cycleRule.updateMany({ where: { agreementId: card }, data: { closingDay: 5 } });
        await settle({ ...refs.recurrence, from: "2026-11-01" });
        await settle(refs.recurrence, { paidOn: "2026-12-03", payer: { kind: "CREDIT", id: card } });
        expect(await overdue()).not.toContain(recurrence);
    }));

    it("recorrência a receber: o dinheiro entra na carteira", inWorld(async ({ settle, ledger, refs, income, wallet, category }) => {
        await settle(refs.income);
        expect(await ledger(income)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [category, -2190], [income, 2190]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [income, -2190], [wallet, 2190]],
        ]);
    }));

    it("acordo avulso no cartão: a competência segue a fatura e o ciclo zera", inWorld(async ({ settle, ledger, read, once, card, category }) => {
        const ref: CycleRef = { type: "ONE_TIME", id: once, from: "2026-12-10" };
        expect(await read(ref)).toMatchObject({ hasEntries: false, expected: 2190 });
        await settle(ref, { payer: { kind: "CREDIT", id: card } });
        expect(await ledger(once)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [once, -2190], [category, 2190]],
            ["TRANSFER", "2026-12-30", "2026-12-26", [card, -2190], [once, 2190]],
        ]);
        expect(await read(ref)).toMatchObject({ remaining: 0 });
    }));

    it("parcela em partes: a primeira lança a parcela inteira, e cada uma abate o restante, até quitar", inWorld(async ({ settle, ledger, read, refs, installment, wallet, category }) => {
        expect(await ledger(installment)).toEqual([]);
        await settle(refs.installment, { remaining: 12000, amount: 5000 });
        expect(await read(refs.installment)).toMatchObject({ remaining: 7000 });
        await settle(refs.installment, { remaining: 7000, amount: 7000 });
        expect(await read(refs.installment)).toMatchObject({ remaining: 0 });
        expect(await ledger(installment)).toEqual([
            ["ACCRUAL", "2026-12-07", "2026-12-07", [installment, -12000], [category, 12000]],
            ["SETTLEMENT", "2026-12-30", "2026-12-07", [wallet, -5000], [installment, 5000]],
            ["SETTLEMENT", "2026-12-30", "2026-12-07", [wallet, -7000], [installment, 7000]],
        ]);
    }));

    it("fatura: o pagamento entra no último dia dela, com a data real no caixa", inWorld(async ({ settle, ledger, read, purchase, refs, wallet, card }) => {
        await purchase("2026-12-20", 80000);
        expect(await read(refs.invoice)).toMatchObject({ to: "2026-12-25", dueDate: "2027-01-02", remaining: 80000 });
        await settle(refs.invoice, { remaining: 80000, amount: 80000 });
        expect((await ledger(card)).at(-1)).toEqual(["SETTLEMENT", "2026-12-30", "2026-12-25", [wallet, -80000], [card, 80000]]);
        expect(await read(refs.invoice)).toMatchObject({ remaining: 0 });
    }));
});

describe("pagar a recorrência sem categoria", () => {
    it("recusa sem escolher; com a escolha, grava no acordo, na conta e no pagamento, e não pergunta de novo", inWorld(async ({ tx, open, operate, ledger, undo, refs, recurrence, category, wallet }) => {
        await tx.balance.update({ where: { id: recurrence }, data: { parentId: null } });
        expect(await open(refs.recurrence)).toMatchObject({ success: true, data: { needsCategory: true } });
        expect(await operate(refs.recurrence)).toMatchObject({ success: false, error: expect.stringMatching(/subcategoria/) });
        expect(await operate(refs.recurrence, {}, { needsCategory: false })).toMatchObject({ success: false, error: expect.stringMatching(/Escolha a categoria/) });
        expect(await ledger(recurrence)).toEqual([]);

        expect(await operate(refs.recurrence, {}, {}, { subcategoryId: category })).toMatchObject({ success: true });
        expect(await tx.balance.findUnique({ where: { id: recurrence } })).toMatchObject({ parentId: category });
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -2190], [category, 2190]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [wallet, -2190], [recurrence, 2190]],
        ]);
        expect(await undo(refs.recurrence)).toMatchObject({ success: true });
        expect(await open(refs.recurrence)).toMatchObject({ data: { needsCategory: false } });
    }));
});

describe("pagar o parcelamento sem categoria", () => {
    it("recusa sem escolher; a escolhida na primeira parcela vale para as outras", inWorld(async ({ tx, open, operate, ledger, refs, installment, category, wallet }) => {
        await tx.balance.update({ where: { id: installment }, data: { parentId: null } });
        const second = { ...refs.installment, from: "2027-01-01" };
        expect(await open(refs.installment)).toMatchObject({ success: true, data: { needsCategory: true, suggestedAmount: 12000 } });
        expect(await operate(refs.installment)).toMatchObject({ success: false, error: expect.stringMatching(/subcategoria/) });
        expect(await operate(refs.installment, {}, { needsCategory: false })).toMatchObject({ success: false, error: expect.stringMatching(/Escolha a categoria/) });
        expect(await ledger(installment)).toEqual([]);

        expect(await operate(refs.installment, {}, {}, { subcategoryId: category })).toMatchObject({ success: true });
        expect(await open(second)).toMatchObject({ data: { needsCategory: false } });
        expect(await operate(second)).toMatchObject({ success: true });
        expect(await ledger(installment)).toEqual([
            ["ACCRUAL", "2026-12-07", "2026-12-07", [installment, -12000], [category, 12000]],
            ["SETTLEMENT", "2026-12-30", "2026-12-07", [wallet, -12000], [installment, 12000]],
            ["ACCRUAL", "2027-01-07", "2027-01-07", [installment, -12000], [category, 12000]],
            ["SETTLEMENT", "2026-12-30", "2027-01-07", [wallet, -12000], [installment, 12000]],
        ]);
    }));
});

describe("pagar um ciclo recusa", () => {
    const refused = async (world: World, balanceId: number, work: Promise<unknown>, message: RegExp) => {
        await expect(work).rejects.toThrow(message);
        expect((await world.ledger(balanceId)).filter(([type]) => type !== "ACCRUAL")).toEqual([]);
    };

    it("o segundo envio igual, inteiro ou em parte", inWorld(async ({ settle, ledger, refs, recurrence, installment }) => {
        await settle(refs.recurrence);
        await expect(settle(refs.recurrence)).rejects.toThrow(/já foi pago/);
        expect(await ledger(recurrence)).toHaveLength(2);

        await settle(refs.installment, { remaining: 12000, amount: 5000 });
        await expect(settle(refs.installment, { remaining: 12000, amount: 5000 })).rejects.toThrow(/mudou enquanto/);
        expect((await ledger(installment)).filter(([type]) => type === "SETTLEMENT")).toHaveLength(1);
    }));

    it("carteira arquivada, cartão de outro tipo e conta que não existe", inWorld(async (world) => {
        const { tx, settle, refs, recurrence, wallet, card } = world;
        await refused(world, recurrence, settle(refs.recurrence, { payer: { kind: "WALLET", id: card } }), /não encontrada/);
        await refused(world, recurrence, settle(refs.recurrence, { payer: { kind: "CREDIT", id: wallet } }), /não encontrado/);
        await tx.balance.update({ where: { id: wallet }, data: { removedAt: new Date() } });
        await refused(world, recurrence, settle(refs.recurrence), /arquivada/);
    }));

    it("ciclo que não existe, tipo trocado e acordo desativado sem lançamento", inWorld(async (world) => {
        const { tx, settle, refs, recurrence } = world;
        await refused(world, recurrence, settle({ ...refs.recurrence, from: "2026-12-02" }), /não existe mais/);
        await refused(world, recurrence, settle({ ...refs.recurrence, type: "ONE_TIME" }), /não existe mais/);
        await refused(world, recurrence, settle({ ...refs.recurrence, id: 999_999_999 }), /não existe/);
        await tx.agreement.update({ where: { balanceId: recurrence }, data: { isActive: false } });
        await refused(world, recurrence, settle(refs.recurrence), /não existe mais/);
    }));

    it("cartão com a fatura longe do ciclo e acordo com outro espaço", inWorld(async (world) => {
        const { tx, settle, refs, recurrence, card } = world;
        const july: CycleRef = { ...refs.recurrence, from: "2026-07-01" };
        await refused(world, recurrence, settle(july, { payer: { kind: "CREDIT", id: card } }), /dia em comum/);

        const other = await tx.financialContext.create({ data: { name: "spec-outro" } });
        const claim = await tx.balance.create({ data: { contextId: other.id, name: "A receber", balanceType: "RECEIVABLE" } });
        await tx.settlementRule.create({ data: { agreementId: recurrence, destinationBalanceId: claim.id, mode: "MANUAL", effectiveFrom: new Date("2026-01-01") } });
        await refused(world, recurrence, settle(refs.recurrence), /outra pessoa/);
    }));
});

describe("desfazer o pagamento", () => {
    it("recorrência: volta a ficar sem lançamento, nada é apagado e pode pagar de novo", inWorld(async ({ tx, settle, undo, ledger, read, refs, recurrence, wallet }) => {
        const before = await read(refs.recurrence);
        await settle(refs.recurrence);
        expect(await undo(refs.recurrence)).toMatchObject({ success: true });
        expect(await read(refs.recurrence)).toEqual(before);
        expect(await ledger(recurrence)).toEqual([]);
        expect(await ledger(wallet)).toEqual([]);
        expect(await tx.entry.groupBy({ by: ["type"], where: { movements: { some: { balanceId: recurrence } } }, _count: true, orderBy: { type: "asc" } })).toMatchObject([
            { type: "ACCRUAL", _count: 1 }, { type: "SETTLEMENT", _count: 1 }, { type: "REVERSAL", _count: 2 },
        ]);
        await settle(refs.recurrence);
        expect(await ledger(recurrence)).toHaveLength(2);
    }));

    it("parcela: volta a ficar sem lançamento, e pagar de novo termina com um pagamento que vale", inWorld(async ({ settle, undo, read, ledger, refs, installment }) => {
        await settle(refs.installment, { remaining: 12000, amount: 5000 });
        await settle(refs.installment, { remaining: 7000, amount: 7000 });
        await undo(refs.installment);
        expect(await read(refs.installment)).toMatchObject({ hasEntries: false, remaining: 12000 });
        expect(await ledger(installment)).toEqual([]);

        await settle(refs.installment, { remaining: 12000, amount: 12000 });
        expect((await ledger(installment)).map(([type]) => type)).toEqual(["ACCRUAL", "SETTLEMENT"]);
        expect(await read(refs.installment)).toMatchObject({ hasEntries: true, remaining: 0 });
    }));

    it("parcela lançada com valor diferente do contrato: o lançamento fica, e a dívida não muda", inWorld(async ({ tx, settle, undo, read, ledger, refs, installment, category }) => {
        await tx.entry.create({
            data: {
                type: "ACCRUAL", description: "Sofá (1/2)", dueDate: new Date("2026-12-07"), competanceDate: new Date("2026-12-07"),
                movements: { create: [{ balanceId: installment, amount: -9000, direction: "DEBIT" }, { balanceId: category, amount: 9000, direction: "CREDIT" }] },
            },
        });
        await settle(refs.installment, { remaining: 9000, amount: 9000 });
        await undo(refs.installment);
        expect((await ledger(installment)).map(([type]) => type)).toEqual(["ACCRUAL"]);
        expect(await read(refs.installment)).toMatchObject({ hasEntries: true, remaining: 9000 });
    }));

    it("pago por duas carteiras: cada valor volta para a sua", inWorld(async ({ tx, contextId, settle, undo, read, ledger, refs, recurrence, installment, wallet, category }) => {
        const { id: other } = await tx.balance.create({ data: { contextId, name: "Outra carteira", balanceType: "WALLET" } });
        const balanceOf = async (balanceId: number) => (await tx.movement.aggregate({ where: { balanceId }, _sum: { amount: true } }))._sum.amount ?? 0;
        // A recorrência já lançada aceita partes, como a parcela.
        await tx.entry.create({
            data: {
                type: "ACCRUAL", description: "Streaming", dueDate: new Date("2026-12-10"), competanceDate: new Date("2026-12-10"),
                movements: { create: [{ balanceId: recurrence, amount: -2190, direction: "CREDIT" }, { balanceId: category, amount: 2190, direction: "DEBIT" }] },
            },
        });

        for (const [ref, total, id] of [[refs.installment, 12000, installment], [refs.recurrence, 2190, recurrence]] as const) {
            await settle(ref, { remaining: total, amount: 1500 });
            await settle(ref, { remaining: total - 1500, amount: total - 1500, payer: { kind: "WALLET", id: other } });
            expect([await balanceOf(wallet), await balanceOf(other), (await read(ref)).remaining]).toEqual([-1500, 1500 - total, 0]);

            expect(await undo(ref)).toMatchObject({ success: true });
            expect([await balanceOf(wallet), await balanceOf(other)]).toEqual([0, 0]);
            expect((await ledger(id)).filter(([type]) => type === "SETTLEMENT")).toEqual([]);
        }
    }));

    it("fatura: só o pagamento dela sai", inWorld(async ({ settle, undo, read, purchase, refs }) => {
        await purchase("2026-12-20", 80000);
        await settle(refs.invoice, { remaining: 80000, amount: 80000 });
        await undo(refs.invoice);
        expect(await read(refs.invoice)).toMatchObject({ remaining: 80000 });
    }));

    it("no cartão com a fatura já paga: recusa até a fatura ser desfeita", inWorld(async ({ settle, undo, ledger, read, refs, recurrence, card }) => {
        await settle(refs.recurrence, { payer: { kind: "CREDIT", id: card } });
        await settle(refs.nextInvoice, { remaining: 2190 });
        expect(await undo(refs.recurrence)).toMatchObject({ success: false, error: expect.stringMatching(/fatura/) });
        expect(await ledger(recurrence)).toHaveLength(2);

        expect(await undo(refs.nextInvoice)).toMatchObject({ success: true });
        expect(await undo(refs.recurrence)).toMatchObject({ success: true });
        expect(await read(refs.nextInvoice)).toMatchObject({ remaining: 0 });
        expect(await ledger(card)).toEqual([]);
    }));

    it("sem pagamento, ou para quem não gerencia o espaço: recusa", inWorld(async ({ tx, contextId, settle, undo, ledger, refs, recurrence }) => {
        expect(await undo(refs.recurrence)).toMatchObject({ success: false, error: expect.stringMatching(/Não há pagamento/) });
        await settle(refs.recurrence);
        await tx.contextMember.updateMany({ where: { contextId }, data: { role: "MEMBER" } });
        expect(await undo(refs.recurrence)).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
        expect(await ledger(recurrence)).toHaveLength(2);
    }));
});

describe("pagar pela operação", () => {
    it("do rascunho ao razão: grava a conta e o pagamento, sem lançamento comum nem categoria nova", inWorld(async ({ tx, contextId, operate, ledger, read, refs, recurrence, wallet, category }) => {
        const result = await operate(refs.recurrence);
        expect(result).toMatchObject({ success: true, data: { mainEntryId: expect.any(Number), counterpartId: null } });
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -2190], [category, 2190]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [wallet, -2190], [recurrence, 2190]],
        ]);
        expect(await tx.entry.count({ where: { type: "DIRECT", movements: { some: { balance: { contextId } } } } })).toBe(0);
        expect(await read(refs.recurrence)).toMatchObject({ hasEntries: true, remaining: 0 });
    }));

    it("no cartão, a receber e parcial: cada um chega ao razão como em pay-cycle", inWorld(async ({ operate, read, ledger, refs, card, income, recurrence }) => {
        expect(await operate(refs.recurrence, { accountId: card, accountKind: "CREDIT" })).toMatchObject({ success: true });
        expect((await ledger(recurrence)).map(([type]) => type)).toEqual(["ACCRUAL", "TRANSFER"]);
        expect(await operate(refs.income)).toMatchObject({ success: true });
        expect((await ledger(income)).map(([type]) => type)).toEqual(["ACCRUAL", "SETTLEMENT"]);
        expect(await operate(refs.installment, { amount: 5000 })).toMatchObject({ success: true });
        expect(await read(refs.installment)).toMatchObject({ remaining: 7000 });
    }));

    it("conta paga em parte, sem lançamento: fica o restante, o resto se paga depois e desfazer volta ao início", inWorld(async ({ operate, read, ledger, undo, refs, recurrence, wallet, category }) => {
        const before = await read(refs.recurrence);
        expect(await operate(refs.recurrence, { amount: 200000 }, { total: 300000 })).toMatchObject({ success: true });
        expect(await ledger(recurrence)).toEqual([
            ["ACCRUAL", "2026-12-10", "2026-12-10", [recurrence, -300000], [category, 300000]],
            ["SETTLEMENT", "2026-12-30", "2026-12-10", [wallet, -200000], [recurrence, 200000]],
        ]);
        expect(await read(refs.recurrence)).toMatchObject({ hasEntries: true, remaining: 100000 });

        expect(await operate(refs.recurrence, { amount: 40000 }, { total: 999999 })).toMatchObject({ success: true });
        expect(await read(refs.recurrence)).toMatchObject({ remaining: 60000 });
        expect(await undo(refs.recurrence)).toMatchObject({ success: true });
        expect(await read(refs.recurrence)).toEqual(before);
        expect(await ledger(wallet)).toEqual([]);
    }));

    it("recebimento em parte: o ciclo guarda o que ainda falta entrar", inWorld(async ({ operate, read, refs }) => {
        expect(await operate(refs.income, { amount: 1000 })).toMatchObject({ success: true });
        expect(await read(refs.income)).toMatchObject({ hasEntries: true, remaining: 1190 });
    }));

    it("sem lançamento: parte no cartão e pago acima da conta são recusados", inWorld(async ({ operate, ledger, refs, card, recurrence }) => {
        expect(await operate(refs.recurrence, { accountId: card, accountKind: "CREDIT", amount: 1000 })).toMatchObject({ success: false, error: expect.stringMatching(/valor inteiro/) });
        expect(await operate(refs.recurrence, { amount: 2191 })).toMatchObject({ success: false, error: expect.stringMatching(/valor da conta/) });
        expect(await ledger(recurrence)).toEqual([]);
    }));

    it("abrir: sugere valor e cartão, e diz por que não dá para pagar", inWorld(async ({ tx, contextId, open, operate, refs, recurrence, card, installment }) => {
        expect(await open(refs.recurrence)).toMatchObject({ success: true, data: { nature: "PAY", agreement: { name: "Streaming" }, parcel: null, dueDate: "2026-12-10", remaining: 0, suggestedAmount: 2190, cardId: null } });
        expect(await open(refs.income)).toMatchObject({ data: { nature: "RECEIVE" } });
        expect(await open(refs.installment)).toMatchObject({ data: { parcel: "Parcela 1 de 2", remaining: 12000, suggestedAmount: 12000 } });

        await tx.settlementRule.create({ data: { agreementId: recurrence, destinationBalanceId: card, mode: "MANUAL", effectiveFrom: new Date("2026-01-01") } });
        expect(await open(refs.recurrence)).toMatchObject({ data: { cardId: card } });

        await operate(refs.recurrence);
        expect(await open(refs.recurrence)).toMatchObject({ success: false, error: expect.stringMatching(/já foi pago/) });
        expect(await open({ ...refs.recurrence, id: installment })).toMatchObject({ success: false, error: expect.stringMatching(/não existe mais/) });
        await tx.contextMember.updateMany({ where: { contextId }, data: { role: "MEMBER" } });
        expect(await open(refs.income)).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
    }));

    it("rascunho adulterado: cartão numa parcela, restante velho e valor acima são recusados", inWorld(async ({ operate, settle, ledger, refs, installment, card }) => {
        const before = await ledger(installment);
        expect(await operate(refs.installment, { accountId: card, accountKind: "CREDIT" })).toMatchObject({ success: false, error: expect.stringMatching(/não serve para esta operação/) });
        expect(await operate(refs.installment, { accountId: card, accountKind: "WALLET" })).toMatchObject({ success: false });
        expect(await operate(refs.installment, { amount: 12001 })).toMatchObject({ success: false, error: expect.stringMatching(/maior/) });
        expect(await ledger(installment)).toEqual(before);

        await settle(refs.installment, { remaining: 12000, amount: 5000 });
        const stale = await operate(refs.installment, { amount: 5000 }, { remaining: 12000 });
        expect(stale).toMatchObject({ success: false, error: expect.stringMatching(/mudou enquanto/) });
    }));
});
