import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { bindAgreementQueries } from "@/domain/agreements/infra/instances";
import { bindCardRepository } from "@/domain/cards/infra/instances";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { bindCycleQueries } from "@/domain/cycles/infra/instances";
import { bindInstallmentRepository } from "@/domain/installments/infra/instances";
import type { AggregateCyclesParams } from "@/domain/cycles/core/cycle.types";
import { makeLoadCycleToPay } from "@/features/pay-cycle/use-cases/load-cycle-to-pay";
import type { UpdateOneTimeInput } from "@/features/update-one-time/schemas/update-one-time.schema";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { CARD_FIXTURE_USERS as USERS } from "@/prisma/seed/presets/card-fixtures.preset";

/** O acordo pontual de ponta a ponta, num espaço novo: criar, editar, pagar, desfazer e cancelar. Cada caso SEMPRE sofre rollback. */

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
let editing: typeof import("@/features/update-one-time/factory");
let executeOperation: typeof import("@/features/record-operation/factory").executeOperation;
let partyId: number;
beforeAll(async () => {
    payCycle = await import("@/features/pay-cycle/factory");
    ({ cancelOneTime } = await import("@/features/cancel-one-time/factory"));
    editing = await import("@/features/update-one-time/factory");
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
            intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {}, SET_ONE_TIME_AMOUNT: {}, ...("accountId" in base && { SUGGEST_PAYMENT_METHOD: {} }) },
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
    let lastStatus: string | undefined;
    const load = makeLoadCycleToPay({
        ...bindAgreementQueries(tx),
        aggregateCycles: async (params: AggregateCyclesParams) => {
            const rows = await bindCycleQueries(tx).aggregateCycles(params);
            lastStatus = rows[0]?.status;
            return rows;
        },
        listParcelsStatus: bindInstallmentRepository(tx).listParcelsStatus,
    });
    const read = async (ref: CycleRef) => (await load(contextId, ref, new Date())).cycle;
    /** A situação do ciclo, como as listas a mostram. */
    const status = async (ref: CycleRef) => {
        await read(ref);
        return lastStatus;
    };
    const open = (ref: CycleRef) => payCycle.getCycleToPay(who, ref);
    const settle = (cycle: CycleRef, payer: { kind: "WALLET" | "CREDIT"; id: number }, amount = 85000, { remaining = 0, total = 85000, categoryId = null }: { remaining?: number; total?: number; categoryId?: number | null } = {}) =>
        payCycle.bindSettleCycle(tx)(contextId, { cycle, remaining, total, amount, paidOn: TODAY, payer, invoiceOn: null, categoryId });
    const undo = (ref: CycleRef) => payCycle.undoCyclePayment(who, ref);
    const cancel = (id: number) => cancelOneTime(who, { id });
    /** Edita a partir do que está gravado, mudando só o que vem em `patch`. */
    const edit = async (id: number, { terms, ...patch }: Partial<Omit<UpdateOneTimeInput, "terms">> & { terms?: Partial<NonNullable<UpdateOneTimeInput["terms"]>> | null } = {}) => {
        const current = await editing.getOneTime(who, id);
        if (!current.success) return current;
        const { name, categoryId, account, state } = current.data;
        return editing.updateOneTime(who, {
            id, description: name, hasCategory: categoryId !== null, categoryId: root, subcategoryId: categoryId, ...patch,
            terms: terms === null ? null : { amount: state.amount, dueDate: state.dueDate, account, ...terms },
        });
    };
    /** Lançamentos que valem da conta: tipo, caixa, competência e movimentos. */
    const ledger = async (balanceId: number) =>
        (
            await tx.entry.findMany({
                where: { movements: { some: { balanceId } }, reversesEntryId: null, reversedBy: { is: null } },
                include: { movements: { orderBy: { id: "asc" } } },
                orderBy: { id: "asc" },
            })
        ).map((e) => [e.type, e.dueDate.toISOString().slice(0, 10), e.competanceDate?.toISOString().slice(0, 10), ...e.movements.map((m) => [m.balanceId, m.amount])]);
    /** Como o pontual nascia antes de `DEC-039`: já lançado na categoria. */
    const post = (id: number, { amount = 85000, due = DUE } = {}) =>
        tx.entry.create({
            data: {
                type: "ACCRUAL", description: "Conserto do carro", dueDate: new Date(`${due}T00:00:00.000Z`), competanceDate: new Date(`${due}T00:00:00.000Z`),
                movements: { create: [{ balanceId: id, amount: -amount, direction: "DEBIT" }, { balanceId: category, amount, direction: "CREDIT" }] },
            },
        });
    return { tx, contextId, who, wallet, root, category, card, operate, create, accounts, read, open, settle, undo, cancel, edit, ledger, status, post };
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
    it("a pagar, sem meio de pagamento: conta, contrato, regra e valor; nada é lançado, e a dívida já conta", inWorld(async ({ tx, contextId, create, category, read, status }) => {
        const { account, ref } = await create();
        const day = new Date(`${DUE}T00:00:00.000Z`);
        expect(account).toMatchObject({ contextId, name: "Conserto do carro", balanceType: "PAYABLE", parentId: category, removedAt: null });
        expect(account.agreement).toMatchObject({ frequency: "ONCE", interval: 1, isActive: true, startsAt: day, endsAt: day, settlementRules: [] });
        expect(account.agreement?.rules).toMatchObject([{ effectiveFrom: day, dueDay: 15, dueMonth: null, closingDay: null, closingMonth: null }]);
        expect(account.agreement?.amountEntries).toMatchObject([{ amount: 85000 }]);
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(0);
        expect(await read(ref)).toMatchObject({ dueDate: DUE, hasEntries: false, expected: 85000 });
        expect(await status(ref)).toBe("PENDING");
    }));

    it("a receber: a conta é de direito, também sem lançamento", inWorld(async ({ create, ledger, status }) => {
        const { account, ref } = await create({ nature: "RECEIVE" });
        expect(account.balanceType).toBe("RECEIVABLE");
        expect(await ledger(account.id)).toEqual([]);
        expect(await status(ref)).toBe("PENDING");
    }));

    it("sem categoria: a conta nasce sem uma, e pagar a pede, grava e lança nela", inWorld(async ({ create, settle, open, accounts, ledger, category, wallet }) => {
        const { account, ref } = await create({ intents: { CREATE_ONE_TIME: {}, SET_ONE_TIME_AMOUNT: {} } });
        expect(account.parentId).toBeNull();
        expect(await open(ref)).toMatchObject({ success: true, data: { needsCategory: true } });
        await expect(settle(ref, { kind: "WALLET", id: wallet })).rejects.toThrow(/Escolha a categoria/);

        await settle(ref, { kind: "WALLET", id: wallet }, 85000, { categoryId: category });
        expect((await accounts())[0].parentId).toBe(category);
        expect(await ledger(category)).toEqual([["ACCRUAL", DUE, DUE, [account.id, -85000], [category, 85000]]]);
    }));

    it("sem valor: nasce sem linha de valor, atrasa como os outros, e o valor é o informado ao pagar", inWorld(async ({ create, settle, undo, open, read, ledger, status, category, wallet }) => {
        const intents = { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} };
        const { account, ref } = await create({ intents });
        expect(account.agreement?.amountEntries).toEqual([]);
        expect(await status(ref)).toBe("PENDING");
        expect(await status((await create({ intents, base: { dueDate: "2026-12-10" } })).ref)).toBe("OVERDUE");
        expect(await open(ref)).toMatchObject({ success: true, data: { remaining: 0, suggestedAmount: 0 } });

        await settle(ref, { kind: "WALLET", id: wallet }, 7300, { total: 7300 });
        expect(await status(ref)).toBe("PAID");
        expect(await ledger(category)).toEqual([["ACCRUAL", DUE, DUE, [account.id, -7300], [category, 7300]]]);
        expect(await undo(ref)).toMatchObject({ success: true });
        expect(await read(ref)).toMatchObject({ hasEntries: false, expected: 0 });
        expect(await status(ref)).toBe("PENDING");
    }));

    it("com carteira ou cartão: guarda a sugestão, que vem marcada ao pagar, sem mexer na conta", inWorld(async ({ create, open, ledger, wallet, card }) => {
        const onWallet = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        expect(onWallet.account.agreement?.settlementRules).toMatchObject([{ destinationBalanceId: wallet, mode: "AUTO", effectiveFrom: new Date(`${DUE}T00:00:00.000Z`) }]);
        expect(await open(onWallet.ref)).toMatchObject({ success: true, data: { walletId: wallet, cardId: null, suggestedAmount: 85000, needsCategory: false } });

        const onCard = await create({ base: { accountId: card, accountKind: "CREDIT" } });
        expect(await open(onCard.ref)).toMatchObject({ data: { walletId: null, cardId: card } });
        expect([await ledger(wallet), await ledger(card)]).toEqual([[], []]);
    }));

    it("carteira sugerida e depois arquivada: não vem marcada", inWorld(async ({ tx, create, open, wallet }) => {
        const { ref } = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        await tx.balance.update({ where: { id: wallet }, data: { removedAt: new Date() } });
        expect(await open(ref)).toMatchObject({ success: true, data: { walletId: null } });
    }));

    it("em data passada, nasce em atraso; no dia 31, fica no dia 31", inWorld(async ({ create, status, read }) => {
        const late = await create({ base: { dueDate: "2026-12-10" } });
        expect(await status(late.ref)).toBe("OVERDUE");
        const lastDay = await create({ base: { dueDate: "2027-03-31" } });
        expect(await read(lastDay.ref)).toMatchObject({ dueDate: "2027-03-31", expected: 85000 });
        expect(await status(lastDay.ref)).toBe("PENDING");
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
    it("na carteira: a conta nasce com o pagamento; desfazer tira os dois e dá para pagar de novo", inWorld(async ({ create, settle, undo, read, ledger, status, wallet, category }) => {
        const { account, ref } = await create();
        const before = await read(ref);
        await settle(ref, { kind: "WALLET", id: wallet });
        expect(await ledger(account.id)).toEqual([
            ["ACCRUAL", DUE, DUE, [account.id, -85000], [category, 85000]],
            ["SETTLEMENT", TODAY, DUE, [wallet, -85000], [account.id, 85000]],
        ]);
        expect(await status(ref)).toBe("PAID");

        expect(await undo(ref)).toMatchObject({ success: true });
        expect(await read(ref)).toEqual(before);
        expect([await ledger(wallet), await ledger(category), await ledger(account.id)]).toEqual([[], [], []]);
        expect(await status(ref)).toBe("PENDING");
        await settle(ref, { kind: "WALLET", id: wallet }, 5000);
        expect(await read(ref)).toMatchObject({ remaining: 80000 });
    }));

    it("a conta que veio com outro valor: vale a paga, e o contrato não muda", inWorld(async ({ create, settle, read, accounts, status, wallet }) => {
        const { ref } = await create();
        await settle(ref, { kind: "WALLET", id: wallet }, 91000, { total: 91000 });
        expect(await status(ref)).toBe("PAID");
        expect(await read(ref)).toMatchObject({ remaining: 0 });
        expect((await accounts())[0].agreement?.amountEntries).toHaveLength(1);
    }));

    it("no cartão: a dívida vai para a fatura e volta ao desfazer", inWorld(async ({ create, settle, undo, ledger, status, card, category }) => {
        const { ref } = await create({ base: { dueDate: "2027-01-10" } });
        await settle(ref, { kind: "CREDIT", id: card });
        expect((await ledger(card)).map(([type]) => type)).toEqual(["TRANSFER"]);
        expect(await undo(ref)).toMatchObject({ success: true });
        expect([await ledger(card), await ledger(category)]).toEqual([[], []]);
        expect(await status(ref)).toBe("PENDING");
    }));

    it("o antigo, que já nascia lançado: paga o que falta e, desfeito, fica igual a um novo", inWorld(async ({ create, post, settle, undo, ledger, status, wallet }) => {
        const { account, ref } = await create();
        await post(account.id);
        expect(await status(ref)).toBe("PENDING");
        await settle(ref, { kind: "WALLET", id: wallet }, 85000, { remaining: 85000 });
        expect(await ledger(account.id)).toHaveLength(2);
        expect(await undo(ref)).toMatchObject({ success: true });
        expect(await ledger(account.id)).toEqual([]);
        expect(await status(ref)).toBe("PENDING");
    }));
});

describe("cancelar o pontual", () => {
    it("arquiva a conta e some do que se paga, sem lançar nada", inWorld(async ({ tx, contextId, create, cancel, open }) => {
        const { account, ref } = await create({ base: { dueDate: "2026-12-10" } });
        expect(await cancel(account.id)).toEqual({ success: true, data: undefined });
        expect(await tx.balance.findUnique({ where: { id: account.id } })).toMatchObject({ removedAt: expect.any(Date) });
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(0);
        expect(await open(ref)).toMatchObject({ success: false });
        expect(await cancel(account.id)).toMatchObject({ success: false, error: expect.stringMatching(/não existe mais/) });
    }));

    it("o antigo, já lançado: estorna sem apagar nada", inWorld(async ({ tx, contextId, create, post, cancel, ledger, category }) => {
        const { account } = await create();
        await post(account.id);
        expect(await cancel(account.id)).toMatchObject({ success: true });
        expect([await ledger(account.id), await ledger(category)]).toEqual([[], []]);
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(2);
        expect((await tx.movement.aggregate({ where: { balanceId: category }, _sum: { amount: true } }))._sum.amount).toBe(0);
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

describe("editar o pontual", () => {
    const LATER = "2027-02-28";
    const day = (date: string) => new Date(`${date}T00:00:00.000Z`);

    it("sem mudança, não grava nada", inWorld(async ({ tx, create, edit, accounts, contextId, wallet }) => {
        const { account } = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        const before = await accounts();
        expect(await edit(account.id)).toEqual({ success: true, data: undefined });
        expect(await accounts()).toEqual(before);
        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(0);
    }));

    it.each(["PAY", "RECEIVE"] as const)("%s: tudo de uma vez, sem lançar nada", (nature) => inWorld(async ({ tx, contextId, create, edit, accounts, read, open, status, root, wallet }) => {
        const { account, ref } = await create({ nature });
        const newSubcategory = { name: "Mecânico", color: "#10B981", icon: "Wrench" };
        expect(await edit(account.id, { description: "Freio", categoryId: root, subcategoryId: null, newSubcategory, terms: { amount: 90000, dueDate: LATER, account: { id: wallet, kind: "WALLET" } } })).toMatchObject({ success: true });

        const [saved] = await accounts();
        const target = saved.parentId!;
        expect(await tx.balance.findUnique({ where: { id: target } })).toMatchObject({ name: "Mecânico", parentId: root });
        expect(saved).toMatchObject({ id: account.id, name: "Freio" });
        expect(saved.agreement).toMatchObject({ startsAt: day(LATER), endsAt: day(LATER) });
        expect(saved.agreement?.rules).toMatchObject([{ effectiveFrom: day(LATER), dueDay: 28 }]);
        expect(saved.agreement?.amountEntries.map(({ amount, reason }) => [amount, reason])).toEqual([[85000, "Valor inicial"], [5000, "Ajuste de valor"]]);
        expect(saved.agreement?.settlementRules).toMatchObject([{ destinationBalanceId: wallet, effectiveFrom: day(LATER) }]);

        expect(await tx.entry.count({ where: { movements: { some: { balance: { contextId } } } } })).toBe(0);

        const moved = { ...ref, from: LATER };
        expect(await read(moved)).toMatchObject({ dueDate: LATER, expected: 90000 });
        expect(await status(moved)).toBe("PENDING");
        expect(await open(moved)).toMatchObject({ data: { walletId: wallet, suggestedAmount: 90000 } });
    })());

    it("o antigo, já lançado: estorna e lança de novo, e a categoria não sai", inWorld(async ({ create, post, edit, ledger, category }) => {
        const { account } = await create();
        await post(account.id);
        expect(await edit(account.id, { hasCategory: false })).toMatchObject({ success: false, error: expect.stringMatching(/não tirar/) });
        expect(await edit(account.id, { terms: { amount: 90000, dueDate: LATER } })).toMatchObject({ success: true });
        expect(await ledger(account.id)).toEqual([["ACCRUAL", LATER, LATER, [account.id, -90000], [category, 90000]]]);
    }));

    it("a categoria entra e sai enquanto nada foi pago", inWorld(async ({ create, edit, accounts, root, category }) => {
        const { account } = await create({ intents: { CREATE_ONE_TIME: {} } });
        await edit(account.id, { hasCategory: true, categoryId: root, subcategoryId: category });
        expect((await accounts())[0].parentId).toBe(category);
        await edit(account.id, { hasCategory: false });
        expect((await accounts())[0].parentId).toBeNull();
    }));

    it("o valor entra e sai enquanto nada foi pago; depois, não sai", inWorld(async ({ create, edit, read, settle, wallet }) => {
        const { account, ref } = await create({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} } });
        expect(await edit(account.id)).toMatchObject({ success: true });
        for (const amount of [9000, null, 5000]) {
            expect(await edit(account.id, { terms: { amount } })).toMatchObject({ success: true });
            expect(await read(ref)).toMatchObject({ expected: amount ?? 0 });
        }
        await settle(ref, { kind: "WALLET", id: wallet }, 1000, { total: 5000 });
        expect(await edit(account.id, { terms: { amount: null } })).toMatchObject({ success: false, error: expect.stringMatching(/mas não tirar/) });
    }));

    it("só a data: um atrasado adiado sai do atraso e leva a sugestão junto", inWorld(async ({ create, edit, status, accounts, card }) => {
        const { account, ref } = await create({ base: { dueDate: "2026-12-10", accountId: card, accountKind: "CREDIT" } });
        expect(await status(ref)).toBe("OVERDUE");
        await edit(account.id, { terms: { dueDate: LATER } });
        expect(await status({ ...ref, from: LATER })).toBe("PENDING");
        const [saved] = await accounts();
        expect(saved.agreement?.amountEntries).toHaveLength(1);
        expect(saved.agreement?.settlementRules).toMatchObject([{ destinationBalanceId: card, effectiveFrom: day(LATER) }]);
        await edit(account.id, { terms: { dueDate: "2026-12-05" } });
        expect(await status({ ...ref, from: "2026-12-05" })).toBe("OVERDUE");
    }));

    it("só o meio de pagamento: troca e tira, sem mexer no razão", inWorld(async ({ create, edit, accounts, ledger, wallet, card }) => {
        const { account } = await create({ base: { accountId: wallet, accountKind: "WALLET" } });
        const before = await ledger(account.id);
        await edit(account.id, { terms: { account: { id: card, kind: "CREDIT" } } });
        expect((await accounts())[0].agreement?.settlementRules).toMatchObject([{ destinationBalanceId: card }]);
        await edit(account.id, { terms: { account: null } });
        expect((await accounts())[0].agreement?.settlementRules).toEqual([]);
        expect(await ledger(account.id)).toEqual(before);
    }));

    it("pago em parte: sobe, muda a data, desce até o pago e recusa abaixo; o pagamento não muda", inWorld(async ({ create, edit, settle, read, ledger, undo, cancel, wallet }) => {
        const { account, ref } = await create();
        await settle(ref, { kind: "WALLET", id: wallet }, 5000);
        const payment = await ledger(wallet);
        const moved = { ...ref, from: LATER };

        await edit(account.id, { terms: { amount: 95000, dueDate: LATER } });
        expect(await read(moved)).toMatchObject({ dueDate: LATER, expected: 95000, remaining: 90000 });
        expect(await edit(account.id, { terms: { amount: 4999 } })).toMatchObject({ success: false, error: expect.stringMatching(/já foi pago/) });
        await edit(account.id, { terms: { amount: 5000 } });
        expect(await read(moved)).toMatchObject({ expected: 5000, remaining: 0 });
        expect(await ledger(wallet)).toEqual(payment);

        expect(await undo(moved)).toMatchObject({ success: true });
        expect(await read(moved)).toMatchObject({ hasEntries: false, expected: 5000 });
        expect(await cancel(account.id)).toMatchObject({ success: true });
        expect(await ledger(account.id)).toEqual([]);
    }));

    it.each(["WALLET", "CREDIT"] as const)("quitado (%s): aceita descrição e categoria, recusa valor e data", (kind) => inWorld(async ({ tx, contextId, create, edit, settle, read, ledger, root, category, wallet, card }) => {
        const { account, ref } = await create({ base: { dueDate: "2027-01-10" } });
        const payer = kind === "WALLET" ? wallet : card;
        await settle(ref, { kind, id: payer });
        const payment = await ledger(payer);
        const other = (await tx.balance.create({ data: { contextId, name: "Mecânico", balanceType: "CATEGORY", parentId: root } })).id;

        expect(await edit(account.id, { description: "Freio", subcategoryId: other, terms: null })).toMatchObject({ success: true });
        expect(await ledger(payer)).toEqual(payment);
        expect([(await ledger(category)).length, (await ledger(other)).length]).toEqual([0, 1]);
        const descriptions = await tx.entry.findMany({ where: { movements: { some: { balanceId: account.id } } }, select: { description: true } });
        expect(descriptions).toEqual([{ description: "Freio" }, { description: "Freio" }]);
        for (const terms of [{ amount: 90000 }, { dueDate: LATER }]) expect(await edit(account.id, { terms })).toMatchObject({ success: false, error: expect.stringMatching(/desfaça primeiro/) });
        expect(await read(ref)).toMatchObject({ remaining: 0 });
    })());

    it("não edita o cancelado, outro tipo de conta nem o de outro espaço", inWorld(async ({ tx, create, cancel, edit, card }) => {
        const { account } = await create();
        await cancel(account.id);
        const other = await tx.financialContext.create({ data: { name: "spec-outro" } });
        const foreign = await tx.balance.create({ data: { contextId: other.id, name: "Alheia", balanceType: "PAYABLE" } });
        for (const id of [account.id, card, foreign.id]) expect(await edit(id)).toMatchObject({ success: false });
    }));

    it("quem não gerencia o espaço não abre nem grava", inWorld(async ({ tx, contextId, create, edit }) => {
        const { account } = await create();
        await tx.contextMember.updateMany({ where: { contextId }, data: { role: "MEMBER" } });
        expect(await edit(account.id)).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
    }));
});
