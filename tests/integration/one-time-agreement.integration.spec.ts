import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bindAgreementQueries } from "@/domain/agreements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { bindCycleQueries } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import { OverdueBalancePrismaQueries } from "@/domain/movements/infra/repositories/overdue-balance-prisma.queries";
import { makeLoadCycleToPay } from "@/features/pay-cycle/use-cases/load-cycle-to-pay";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { CARD_FIXTURE_USERS as USERS } from "@/prisma/seed/presets/card-fixtures.preset";

/** O acordo pontual de ponta a ponta, num espaço novo: criar, pagar, desfazer e cancelar. Cada caso SEMPRE sofre rollback. */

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
const DUE = "2027-01-15";

let payCycle: typeof import("@/features/pay-cycle/factory");
let cancelOneTime: typeof import("@/features/cancel-one-time/factory").cancelOneTime;
let executeOperation: typeof import("@/features/record-operation/factory").executeOperation;
let partyId: number;
beforeAll(async () => {
    payCycle = await import("@/features/pay-cycle/factory");
    ({ cancelOneTime } = await import("@/features/cancel-one-time/factory"));
    ({ executeOperation } = await import("@/features/record-operation/factory"));
    partyId = (await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email: USERS.owner.email } } } })).partyId;
});
beforeEach(() => void vi.useFakeTimers({ toFake: ["Date"], now: new Date(`${TODAY}T15:00:00`) }));
afterEach(() => void vi.useRealTimers());
afterAll(() => prisma.$disconnect());

/** Espaço novo com carteira, cartão que fecha dia 25 e categoria. */
async function setup(tx: Prisma.TransactionClient) {
    const { id: contextId } = await tx.financialContext.create({ data: { name: "spec-one-time" } });
    await tx.contextMember.create({ data: { contextId, partyId, role: "OWNER", status: "ACTIVE", joinedAt: new Date() } });
    const balance = async (data: { name: string; balanceType: "WALLET" | "CATEGORY"; parentId?: number }) =>
        (await tx.balance.create({ data: { ...data, contextId }, select: { id: true } })).id;
    const wallet = await balance({ name: "Carteira", balanceType: "WALLET" });
    const root = await balance({ name: "Casa", balanceType: "CATEGORY" });
    const category = await balance({ name: "Reparos", balanceType: "CATEGORY", parentId: root });
    const { id: card } = await bindCardRepository(tx).create({ contextId, name: "Cartão", limit: 100000, closingDay: 25, dueDay: 2, startsOn: "2026-01-01" });

    const who = { contextId, partyId };
    const operate = ({ base = {}, ...patch }: { base?: object } & Record<string, unknown> = {}) =>
        executeOperation(who, {
            nature: "PAY", categoryId: root, subcategoryId: category, newCategory: null, newSubcategory: null,
            base: { amount: 85000, dueDate: DUE, description: "Conserto do carro", ...base },
            intents: { CREATE_ONE_TIME: {} },
            ...patch,
        });
    const accounts = () => tx.balance.findMany({ where: { contextId, balanceType: { in: ["PAYABLE", "RECEIVABLE"] } }, include: { agreement: { include: { rules: true, amountEntries: true, settlementRules: true } } } });
    /** Cria e devolve a conta do acordo com o ciclo único dela. */
    const create = async (input?: Parameters<typeof operate>[0]) => {
        const result = await operate(input);
        if (!result.success) throw new Error(result.error);
        const account = (await accounts()).at(-1)!;
        const from = account.agreement!.startsAt.toISOString().slice(0, 10);
        return { account, ref: { type: "ONE_TIME", id: account.id, from } satisfies CycleRef };
    };
    const load = makeLoadCycleToPay({
        ...bindAgreementQueries(tx),
        aggregateCycles: bindCycleQueries(tx).aggregateCycles,
        listParcelsStatus: bindInstallmentRepository(tx).listParcelsStatus,
    });
    const read = async (ref: CycleRef) => (await load(contextId, ref, new Date())).cycle;
    const open = (ref: CycleRef) => payCycle.getCycleToPay(who, ref);
    const settle = (cycle: CycleRef, payer: { kind: "WALLET" | "CREDIT"; id: number }, amount = 85000, remaining = 85000) =>
        payCycle.bindSettleCycle(tx)(contextId, { cycle, remaining, total: 85000, amount, paidOn: TODAY, payer });
    const undo = (ref: CycleRef) => payCycle.undoCyclePayment(who, ref);
    const cancel = (id: number) => cancelOneTime(who, { id });
    /** Lançamentos que valem da conta: tipo, caixa, competência e movimentos. */
    const ledger = async (balanceId: number) =>
        (
            await tx.entry.findMany({
                where: { movements: { some: { balanceId } }, reversesEntryId: null, reversedBy: { is: null } },
                include: { movements: { orderBy: { id: "asc" } } },
                orderBy: { id: "asc" },
            })
        ).map((e) => [e.type, e.dueDate.toISOString().slice(0, 10), e.competanceDate?.toISOString().slice(0, 10), ...e.movements.map((m) => [m.balanceId, m.amount])]);
    const overdue = () => new OverdueBalancePrismaQueries(tx).findOverdueBalanceIds(contextId, TODAY);
    return { tx, contextId, who, wallet, root, category, card, operate, create, accounts, read, open, settle, undo, cancel, ledger, overdue };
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

describe("criar o pontual grava", () => {
    it("a pagar, sem meio de pagamento: conta, contrato, regra, valor e a dívida; nenhum lançamento comum", inWorld(async ({ tx, contextId, create, ledger, category, read }) => {
        const { account, ref } = await create();
        const day = new Date(`${DUE}T00:00:00.000Z`);
        expect(account).toMatchObject({ contextId, name: "Conserto do carro", balanceType: "PAYABLE", parentId: category, removedAt: null });
        expect(account.agreement).toMatchObject({ frequency: "ONCE", interval: 1, isActive: true, startsAt: day, endsAt: day, settlementRules: [] });
        expect(account.agreement?.rules).toMatchObject([{ effectiveFrom: day, dueDay: 15, dueMonth: null, closingDay: null, closingMonth: null }]);
        expect(account.agreement?.amountEntries).toMatchObject([{ amount: 85000 }]);
        expect(await ledger(account.id)).toEqual([["ACCRUAL", DUE, DUE, [account.id, -85000], [category, 85000]]]);
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(1);
        expect(await read(ref)).toMatchObject({ dueDate: DUE, hasEntries: true, expected: 85000, remaining: 85000 });
    }));

    it("a receber: o direito, com os sinais invertidos", inWorld(async ({ create, ledger, category, read }) => {
        const { account, ref } = await create({ nature: "RECEIVE" });
        expect(account.balanceType).toBe("RECEIVABLE");
        expect(await ledger(account.id)).toEqual([["ACCRUAL", DUE, DUE, [category, -85000], [account.id, 85000]]]);
        expect(await read(ref)).toMatchObject({ remaining: 85000 });
    }));

    it("com carteira ou cartão: guarda a sugestão, que vem marcada ao pagar, sem mexer na conta", inWorld(async ({ create, open, ledger, wallet, card }) => {
        const onWallet = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        expect(onWallet.account.agreement?.settlementRules).toMatchObject([{ destinationBalanceId: wallet, mode: "AUTO", effectiveFrom: new Date(`${DUE}T00:00:00.000Z`) }]);
        expect(await open(onWallet.ref)).toMatchObject({ success: true, data: { walletId: wallet, cardId: null, suggestedAmount: 85000 } });

        const onCard = await create({ base: { accountId: card, accountKind: "CREDIT" } });
        expect(await open(onCard.ref)).toMatchObject({ data: { walletId: null, cardId: card } });
        expect([await ledger(wallet), await ledger(card)]).toEqual([[], []]);
    }));

    it("carteira sugerida e depois arquivada: não vem marcada", inWorld(async ({ tx, create, open, wallet }) => {
        const { ref } = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        await tx.balance.update({ where: { id: wallet }, data: { removedAt: new Date() } });
        expect(await open(ref)).toMatchObject({ success: true, data: { walletId: null } });
    }));

    it("em data passada, nasce em atraso; no dia 31, fica no dia 31", inWorld(async ({ create, overdue, read }) => {
        const late = await create({ base: { dueDate: "2026-12-10" } });
        expect(await overdue()).toContain(late.account.id);
        const lastDay = await create({ base: { dueDate: "2027-03-31" } });
        expect(await read(lastDay.ref)).toMatchObject({ dueDate: "2027-03-31", remaining: 85000 });
        expect(await overdue()).not.toContain(lastDay.account.id);
    }));

    it("com categoria nova: cria a categoria e liga a conta a ela", inWorld(async ({ tx, create, root }) => {
        const { account } = await create({ categoryId: root, subcategoryId: null, newSubcategory: { name: "Mecânico", color: "#10B981", icon: "Wrench" } });
        expect(await tx.balance.findUnique({ where: { id: account.parentId! } })).toMatchObject({ name: "Mecânico", parentId: root });
    }));
});

describe("criar o pontual recusa", () => {
    it("conta de outro espaço ou arquivada, sem gravar nada", inWorld(async ({ tx, operate, accounts, wallet }) => {
        const other = await tx.financialContext.create({ data: { name: "spec-outro" } });
        const foreign = await tx.balance.create({ data: { contextId: other.id, name: "Alheia", balanceType: "WALLET" } });
        expect(await operate({ base: { accountId: foreign.id, accountKind: "WALLET" } })).toMatchObject({ success: false, error: expect.stringMatching(/não encontrada/) });
        await tx.balance.update({ where: { id: wallet }, data: { removedAt: new Date() } });
        expect(await operate({ base: { accountId: wallet, accountKind: "WALLET" } })).toMatchObject({ success: false, error: expect.stringMatching(/arquivada/) });
        expect(await accounts()).toEqual([]);
    }));

    it("quem não gerencia o espaço", inWorld(async ({ tx, contextId, operate, accounts }) => {
        await tx.contextMember.updateMany({ where: { contextId }, data: { role: "MEMBER" } });
        expect(await operate()).toMatchObject({ success: false });
        expect(await accounts()).toEqual([]);
    }));
});

describe("pagar e desfazer o pontual", () => {
    it("na carteira: quita; desfazer devolve o restante inteiro e dá para pagar de novo", inWorld(async ({ create, settle, undo, read, ledger, wallet, category }) => {
        const { account, ref } = await create();
        const before = await read(ref);
        await settle(ref, { kind: "WALLET", id: wallet });
        expect(await ledger(account.id)).toEqual([
            ["ACCRUAL", DUE, DUE, [account.id, -85000], [category, 85000]],
            ["SETTLEMENT", TODAY, DUE, [wallet, -85000], [account.id, 85000]],
        ]);
        expect(await read(ref)).toMatchObject({ remaining: 0 });

        expect(await undo(ref)).toMatchObject({ success: true });
        expect(await read(ref)).toEqual(before);
        expect(await ledger(wallet)).toEqual([]);
        await settle(ref, { kind: "WALLET", id: wallet }, 5000);
        expect(await read(ref)).toMatchObject({ remaining: 80000 });
    }));

    it("no cartão: a dívida vai para a fatura e volta ao desfazer", inWorld(async ({ create, settle, undo, read, ledger, card }) => {
        const { ref } = await create({ base: { dueDate: "2027-01-10" } });
        await settle(ref, { kind: "CREDIT", id: card });
        expect((await ledger(card)).map(([type]) => type)).toEqual(["TRANSFER"]);
        expect(await undo(ref)).toMatchObject({ success: true });
        expect(await ledger(card)).toEqual([]);
        expect(await read(ref)).toMatchObject({ remaining: 85000 });
    }));
});

describe("cancelar o pontual", () => {
    it("estorna o lançamento, arquiva a conta e some do que se paga, sem apagar nada", inWorld(async ({ tx, contextId, create, cancel, open, ledger, category, overdue }) => {
        const { account, ref } = await create({ base: { dueDate: "2026-12-10" } });
        expect(await cancel(account.id)).toEqual({ success: true, data: undefined });
        expect(await tx.balance.findUnique({ where: { id: account.id } })).toMatchObject({ removedAt: expect.any(Date) });
        expect([await ledger(account.id), await ledger(category)]).toEqual([[], []]);
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(2);
        expect((await tx.movement.aggregate({ where: { balanceId: category }, _sum: { amount: true } }))._sum.amount).toBe(0);
        expect(await open(ref)).toMatchObject({ success: false });
        expect(await overdue()).not.toContain(account.id);
        expect(await cancel(account.id)).toMatchObject({ success: false, error: expect.stringMatching(/não existe mais/) });
    }));

    it("com pagamento, mesmo em parte, recusa; depois de desfazer, cancela", inWorld(async ({ create, settle, undo, cancel, ledger, wallet }) => {
        const { account, ref } = await create({ nature: "RECEIVE" });
        await settle(ref, { kind: "WALLET", id: wallet }, 5000);
        expect(await cancel(account.id)).toMatchObject({ success: false, error: expect.stringMatching(/Desfaça primeiro/) });
        expect(await ledger(account.id)).toHaveLength(2);
        await undo(ref);
        expect(await cancel(account.id)).toMatchObject({ success: true });
        expect(await ledger(account.id)).toEqual([]);
    }));

    it("não cancela conta de outro tipo nem de outro espaço", inWorld(async ({ tx, cancel, card }) => {
        const other = await tx.financialContext.create({ data: { name: "spec-outro" } });
        const foreign = await tx.balance.create({ data: { contextId: other.id, name: "Alheia", balanceType: "PAYABLE" } });
        for (const id of [card, foreign.id]) expect(await cancel(id)).toMatchObject({ success: false });
        expect(await tx.balance.count({ where: { id: { in: [card, foreign.id] }, removedAt: null } })).toBe(2);
    }));
});
