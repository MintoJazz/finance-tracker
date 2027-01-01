import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import type { UpdateRecurrenceInput } from "../schemas/update-recurrence.schema";
import { makeUpdateRecurrence, type UpdateRecurrenceTx } from "./update-recurrence.use-case";

const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const data: UpdateRecurrenceInput = {
    id: 900,
    name: "Aluguel novo",
    hasPaymentMethod: false,
    paymentMethod: null,
    hasCategory: true,
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

function setup({ access = "ok" as Access, record = {} as { isArchived?: boolean; direction?: "CREDIT" } | null, input = data, hasLiveEntries = false, suggested = null as number | null } = {}) {
    const calls: unknown[] = [];
    const tx: UpdateRecurrenceTx = {
        findByIdAndContextId: async () => record && { id: 900, name: "Aluguel", isArchived: false, isActive: true, direction: "DEBIT" as const, ...record },
        resolveSubcategoryId: async (contextId) => (calls.push(["resolve", contextId]), 11),
        hasLiveEntries: async () => hasLiveEntries,
        findWallet: async () => ({ id: 8, name: "Conta", isArchived: false }) as WalletEntity,
        findCard: async () => ({ id: 7, name: "Nubank", isArchived: false }) as CardEntity,
        findSettlementRule: async () => (suggested === null ? null : ({ destinationBalanceId: suggested, destinationType: "WALLET" } as SettlementRuleVersion)),
        saveSettlementRule: async ({ agreementId, destinationBalanceId }) => void calls.push(["rule", agreementId, destinationBalanceId]),
        deleteSettlementRules: async (id) => void calls.push(["delete-rules", id]),
        update: async (...args) => {
            calls.push(["update", ...args]);
            return { id: 900, name: args[2].name };
        },
    };
    const update = makeUpdateRecurrence({ findSpaceAccess: findSpaceAccess(access), runInTransaction: (work) => work(tx) });
    return { calls, run: () => update(session, input) };
}

describe("updateRecurrence", () => {
    it("renomeia e reclassifica no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 900, name: "Aluguel novo" } });
        expect(calls).toEqual([["resolve", 100], ["update", 900, 100, { name: "Aluguel novo", subcategoryId: 11 }]]);
    });

    describe("sem categoria", () => {
        const input = { ...data, hasCategory: false };

        it("sem lançamento, tira a categoria", async () => {
            const { calls, run } = setup({ input });
            expect((await run()).success).toBe(true);
            expect(calls).toEqual([["update", 900, 100, { name: "Aluguel novo", subcategoryId: null }]]);
        });

        it("com lançamento, recusa", async () => {
            const { calls, run } = setup({ input, hasLiveEntries: true });
            expect(await run()).toMatchObject({ success: false, error: expect.stringMatching(/já tem lançamentos/) });
            expect(calls).toEqual([]);
        });
    });

    it("troca o meio de pagamento sugerido", async () => {
        const { calls, run } = setup({ input: { ...data, hasPaymentMethod: true, paymentMethod: { id: 7, kind: "CREDIT" } } });
        expect((await run()).success).toBe(true);
        expect(calls).toContainEqual(["rule", 900, 7]);
    });

    it("com a opção desligada, tira o sugerido, mesmo que um tenha vindo", async () => {
        const { calls, run } = setup({ suggested: 8, input: { ...data, paymentMethod: { id: 8, kind: "WALLET" } } });
        expect((await run()).success).toBe(true);
        expect(calls).toContainEqual(["delete-rules", 900]);
    });

    it("recusa um cartão numa receita", async () => {
        const { calls, run } = setup({ record: { direction: "CREDIT" }, input: { ...data, hasPaymentMethod: true, paymentMethod: { id: 7, kind: "CREDIT" } } });
        expect(await run()).toEqual({ success: false, error: "Uma conta a receber não pode ser recebida num cartão." });
        expect(calls).not.toContainEqual(["rule", 900, 7]);
    });

    it.each([
        ["inexistente", { record: null }, "Recorrência não encontrada."],
        ["arquivada", { record: { isArchived: true } }, "Não é possível editar uma recorrência arquivada."],
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
    ])("não grava: %s", async (_, options, error) => {
        const { calls, run } = setup(options);
        expect(await run()).toEqual({ success: false, error });
        expect(calls).toEqual([]);
    });
});
