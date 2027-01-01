import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryDomainError } from "@/domain/categories/core/category-errors";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import type { CreateRecurrenceFormValues } from "../schemas/create-recurrence.schema";
import { makeCreateRecurrence, type CreateRecurrenceTx } from "./create-recurrence.use-case";

const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const data: CreateRecurrenceFormValues = {
    direction: "DEBIT",
    name: "Aluguel",
    hasAmount: true,
    amount: 150000,
    frequency: "MONTHLY",
    startDate: "2026-11-17",
    hasCustomClosingDate: false,
    dueDay: 10,
    closingDay: 5,
    dueMonth: 11,
    closingMonth: 11,
    hasPaymentMethod: false,
    paymentMethod: null,
    hasCategory: true,
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

function setup({ access = "ok" as Access, resolveError = null as Error | null, createError = null as Error | null, input = data } = {}) {
    const calls: unknown[] = [];
    let committed = false;
    const tx: CreateRecurrenceTx = {
        resolveSubcategoryId: async (contextId) => {
            calls.push(["resolve", contextId]);
            if (resolveError) throw resolveError;
            return 11;
        },
        create: async (recurrence) => {
            if (createError) throw createError;
            calls.push(["create", recurrence]);
            return { id: 900, name: recurrence.name };
        },
        findWallet: async (id, contextId) => (calls.push(["wallet", id, contextId]), { id, name: "Conta", isArchived: false } as WalletEntity),
        findCard: async (id, contextId) => (calls.push(["card", id, contextId]), { id, name: "Nubank", isArchived: false } as CardEntity),
        saveSettlementRule: async (rule) => void calls.push(["rule", rule]),
    };
    const create = makeCreateRecurrence({
        findSpaceAccess: findSpaceAccess(access),
        runInTransaction: async (work) => {
            const result = await work(tx);
            committed = true;
            return result;
        },
    });
    return { calls, isCommitted: () => committed, run: () => create(session, input) };
}

/** O que chega ao repositório: o meio de pagamento vai para a regra de baixa, não para a conta. */
const { hasPaymentMethod, paymentMethod, hasCategory, hasAmount, ...account } = data;

describe("createRecurrence", () => {
    it("guarda o meio de pagamento como sugestão, desde o início", async () => {
        const { calls, run } = setup({ input: { ...data, hasPaymentMethod: true, paymentMethod: { id: 7, kind: "CREDIT" } } });
        expect((await run()).success).toBe(true);
        expect(calls).toEqual([
            ["card", 7, 100],
            ["resolve", 100],
            ["create", { ...account, contextId: 100, subcategoryId: 11 }],
            ["rule", { agreementId: 900, destinationBalanceId: 7, mode: "AUTO", effectiveFrom: "2026-11-17" }],
        ]);
    });

    it("com a opção desligada, o meio de pagamento não vale", async () => {
        const { calls, run } = setup({ input: { ...data, paymentMethod: { id: 7, kind: "CREDIT" } } });
        expect((await run()).success).toBe(true);
        expect(hasPaymentMethod).toBe(false);
        expect(calls).toEqual([["resolve", 100], ["create", { ...account, contextId: 100, subcategoryId: 11 }]]);
    });

    it("sem categoria, cria sem resolver nenhuma", async () => {
        const { calls, run } = setup({ input: { ...data, hasCategory: false } });
        expect((await run()).success).toBe(true);
        expect(hasCategory).toBe(true);
        expect(calls).toEqual([["create", { ...account, contextId: 100, subcategoryId: null }]]);
    });

    it("com a opção do valor desligada, cria sem valor, mesmo que um tenha sido digitado", async () => {
        const { calls, run } = setup({ input: { ...data, hasAmount: false } });
        expect((await run()).success).toBe(true);
        expect(hasAmount).toBe(true);
        expect(calls).toEqual([["resolve", 100], ["create", { ...account, amount: null, contextId: 100, subcategoryId: 11 }]]);
    });

    it("não cria receita num cartão", async () => {
        const { calls, run, isCommitted } = setup({ input: { ...data, direction: "CREDIT", hasPaymentMethod: true, paymentMethod: { id: 7, kind: "CREDIT" } } });
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([["card", 7, 100]]);
        expect(isCommitted()).toBe(false);
    });

    it("resolve a subcategoria e cria a recorrência no contexto da sessão, na mesma transação", async () => {
        const { calls, run, isCommitted } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 900, name: "Aluguel" } });
        expect(calls).toEqual([["resolve", 100], ["create", { ...account, contextId: 100, subcategoryId: 11 }]]);
        expect(paymentMethod).toBeNull();
        expect(isCommitted()).toBe(true);
    });

    it.each(["no-permission", "not-member"] as const)("recusa: %s", async (access) => {
        const { calls, run } = setup({ access });
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });

    it("converte o erro de domínio de categorias em mensagem", async () => {
        const { run } = setup({ resolveError: new CategoryDomainError("Nome inválido", "EMPTY_NAME") });
        expect(await run()).toEqual({ success: false, error: "Nome inválido" });
    });

    it("falha ao gravar devolve mensagem genérica e não confirma a transação", async () => {
        const { run, isCommitted } = setup({ createError: new Error("db down") });
        expect(await run()).toEqual({ success: false, error: INTERNAL });
        expect(isCommitted()).toBe(false);
    });
});
