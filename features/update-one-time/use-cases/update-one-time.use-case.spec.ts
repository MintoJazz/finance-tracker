import { describe, expect, it } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import type { UpdateOneTimeInput } from "../schemas/update-one-time.schema";
import { makeGetOneTime } from "./get-one-time.use-case";
import { makeUpdateOneTime, type UpdateOneTimeTx } from "./update-one-time.use-case";

const DUE = "2027-01-15";
const account = (type: AgreementAccount["type"] = "PAYABLE", frequency: AgreementAccount["contract"]["frequency"] = "ONCE"): AgreementAccount => ({
    id: 60, name: "Conserto", icon: null, color: null, type, isEnabled: true, isArchived: false, createdAt: "2026-12-30",
    category: { id: 9, name: "Reparos", icon: null, color: null },
    contract: { frequency, interval: 1, startsAt: DUE, endsAt: DUE, rules: [] },
});
const live = (id: number, type: LiveEntry["type"], own: number): LiveEntry => ({
    id, type, competenceDate: DUE, movements: [{ balanceId: 60, amount: own }, { balanceId: 9, amount: -own }],
});
const link = (type: SettlementLink["other"]["type"], contextId = 1): SettlementLink => ({ balanceId: 60, direction: "OUT", mode: "AUTO", other: { balanceId: 20, contextId, type } });
const BILL = live(1, "ACCRUAL", -85000);

function setup({ accounts = [account()], links = [] as SettlementLink[], entries = [BILL], canManageBalances = true } = {}) {
    const calls: unknown[][] = [];
    const record = (name: string) => async (...args: unknown[]) => void calls.push([name, ...args]);
    const tx: UpdateOneTimeTx = {
        lockBalance: async () => undefined,
        listAgreementAccounts: async () => accounts,
        listSettlementLinks: async () => links,
        findContract: async () => ({ amountEntries: [{ amount: 85000, effectiveAt: DUE }] }),
        listLiveEntries: async () => entries,
        resolveSubcategoryId: async (_, { subcategoryId }) => subcategoryId ?? 99,
        findWallet: async (id) => ({ id, isArchived: id === 404 }) as WalletEntity,
        findCard: async (id) => ({ id, isArchived: false }) as CardEntity,
        updateAccount: record("conta"),
        renameLiveEntries: record("descrição"),
        reclassifyAccrual: record("categoria"),
        createReversal: async (_, id) => {
            calls.push(["estorna", id]);
            return { id: 100 };
        },
        createEntry: async (_, entry) => {
            calls.push(["lança", entry.description, entry.dueDate, ...entry.movements.map(({ balanceId, amount }) => [balanceId, amount])]);
            return { id: 101 };
        },
        moveOneTime: record("move"),
        addAmountEntry: async ({ delta }) => void calls.push(["valor", delta]),
        deleteSettlementRules: record("tira meio"),
        saveSettlementRule: async ({ destinationBalanceId, effectiveFrom }) => void calls.push(["põe meio", destinationBalanceId, effectiveFrom]),
    };
    const deps = { findSpaceAccess: async () => ({ canManageBalances }), runInTransaction: <T>(work: (tx: UpdateOneTimeTx) => Promise<T>) => work(tx) };
    const session = { partyId: 5, contextId: 1 };
    const update = makeUpdateOneTime(deps);
    const terms = (patch: Partial<NonNullable<UpdateOneTimeInput["terms"]>> = {}) => ({ amount: 85000, dueDate: DUE, account: null, ...patch });
    const run = (patch: Partial<UpdateOneTimeInput> = {}) => update(session, { id: 60, description: "Conserto", hasCategory: true, categoryId: 8, subcategoryId: 9, terms: terms(), ...patch });
    return { calls, run, terms, get: () => makeGetOneTime(deps)(session, 60) };
}

const OK = { success: true, data: undefined };

describe("updateOneTime grava só o que mudou", () => {
    it("nada mudou: nada", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual(OK);
        expect(calls).toEqual([]);
    });

    it("a descrição, na conta e nos lançamentos", async () => {
        const { calls, run } = setup();
        await run({ description: "Conserto do carro" });
        expect(calls).toEqual([["conta", 60, 1, { name: "Conserto do carro", parentId: 9 }], ["descrição", 60, 1, "Conserto do carro"]]);
    });

    it("a categoria, existente ou nova, na conta e na dívida", async () => {
        const { calls, run } = setup();
        await run({ subcategoryId: 10 });
        await run({ subcategoryId: null, newSubcategory: { name: "Mecânico", color: null, icon: null } });
        expect(calls).toEqual([10, 99].flatMap((parentId) => [["conta", 60, 1, { name: "Conserto", parentId }], ["categoria", 1, 1, parentId]]));
    });

    it("o valor e a data: um estorno e um lançamento, já com a descrição e a categoria novas", async () => {
        const { calls, run, terms } = setup();
        await run({ description: "Freio", subcategoryId: 10, terms: terms({ amount: 90000, dueDate: "2027-02-01" }) });
        expect(calls.slice(3)).toEqual([["estorna", 1], ["lança", "Freio", "2027-02-01", [60, -90000], [10, 90000]], ["move", 60, "2027-02-01"], ["valor", 5000]]);
    });

    it("só o valor não move o contrato; a receber inverte os sinais", async () => {
        const { calls, run, terms } = setup({ accounts: [account("RECEIVABLE")], entries: [live(1, "ACCRUAL", 85000)] });
        await run({ terms: terms({ amount: 80000 }) });
        expect(calls).toEqual([["estorna", 1], ["lança", "Conserto", DUE, [9, -80000], [60, 80000]], ["valor", -5000]]);
    });

    it("o meio de pagamento: troca, tira e, igual, não mexe", async () => {
        const { calls, run, terms } = setup({ links: [link("WALLET")] });
        await run({ terms: terms({ account: { id: 20, kind: "WALLET" } }) });
        expect(calls).toEqual([]);
        await run({ terms: terms({ account: { id: 21, kind: "CREDIT" } }) });
        await run();
        expect(calls).toEqual([["tira meio", 60], ["põe meio", 21, DUE], ["tira meio", 60]]);
    });
});

describe("updateOneTime sem lançamento", () => {
    it("o valor e a data mudam só no contrato; a categoria, só na conta, e pode sair", async () => {
        const { calls, run, terms } = setup({ entries: [] });
        await run({ subcategoryId: 10, terms: terms({ amount: 90000, dueDate: "2027-02-01" }) });
        await run({ hasCategory: false });
        expect(calls).toEqual([["conta", 60, 1, { name: "Conserto", parentId: 10 }], ["move", 60, "2027-02-01"], ["valor", 5000], ["conta", 60, 1, { name: "Conserto", parentId: null }]]);
    });

    it("com lançamento, a categoria não sai", async () => {
        const { calls, run } = setup();
        expect(await run({ hasCategory: false })).toMatchObject({ success: false, error: expect.stringMatching(/não tirar/) });
        expect(calls).toEqual([]);
    });
});

describe("updateOneTime com pagamento", () => {
    it("em parte: aceita até o valor já pago e recusa abaixo", async () => {
        const { calls, run, terms } = setup({ entries: [BILL, live(2, "SETTLEMENT", 5000)] });
        expect(await run({ terms: terms({ amount: 4999 }) })).toMatchObject({ success: false, error: expect.stringMatching(/menor que o que já foi pago/) });
        expect(calls).toEqual([]);
        expect(await run({ terms: terms({ amount: 5000 }) })).toEqual(OK);
    });

    it("inteiro: aceita descrição e categoria e recusa valor, data e meio de pagamento", async () => {
        const { calls, run, terms } = setup({ entries: [BILL, live(2, "TRANSFER", 85000)] });
        for (const patch of [{ amount: 90000 }, { dueDate: "2027-02-01" }, { account: { id: 20, kind: "WALLET" as const } }]) {
            expect(await run({ terms: terms(patch) })).toMatchObject({ success: false, error: expect.stringMatching(/desfaça primeiro/) });
        }
        expect(calls).toEqual([]);
        expect(await run({ description: "Freio", subcategoryId: 10, terms: null })).toEqual(OK);
        expect(calls.map(([name]) => name)).toEqual(["conta", "descrição", "categoria"]);
    });
});

describe("updateOneTime recusa", () => {
    it.each([
        ["recorrência", { accounts: [account("PAYABLE", "MONTHLY")] }, "não existe mais"],
        ["cartão", { accounts: [account("CREDIT")] }, "não existe mais"],
        ["cancelado", { accounts: [] }, "não existe mais"],
        ["com outra pessoa", { links: [link("RECEIVABLE", 2)] }, "outra pessoa"],
        ["sem permissão", { canManageBalances: false }, "Sem permissão"],
    ])("%s, ao abrir e ao gravar", async (_, options, message) => {
        const { calls, run, get } = setup(options);
        const refusal = { success: false, error: expect.stringContaining(message) };
        expect(await run({ description: "Outra" })).toEqual(refusal);
        expect(await get()).toEqual(refusal);
        expect(calls).toEqual([]);
    });

    it("carteira arquivada e cartão numa conta a receber", async () => {
        const archived = setup();
        expect(await archived.run({ terms: archived.terms({ account: { id: 404, kind: "WALLET" } }) })).toMatchObject({ error: expect.stringMatching(/arquivada/) });
        const receivable = setup({ accounts: [account("RECEIVABLE")], entries: [live(1, "ACCRUAL", 85000)] });
        expect(await receivable.run({ terms: receivable.terms({ account: { id: 21, kind: "CREDIT" } }) })).toMatchObject({ error: expect.stringMatching(/cartão/) });
        expect([...archived.calls, ...receivable.calls]).toEqual([]);
    });
});
