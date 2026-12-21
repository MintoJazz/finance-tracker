import { beforeEach, describe, expect, it, vi } from "vitest";
import { CategoryDomainError } from "@/domain/categories/core/category-errors";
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
    amount: 150000,
    frequency: "MONTHLY",
    startDate: "2026-11-17",
    hasCustomClosingDate: false,
    dueDay: 10,
    closingDay: 5,
    dueMonth: 11,
    closingMonth: 11,
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

function setup({ access = "ok" as Access, resolveError = null as Error | null, createError = null as Error | null } = {}) {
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
    };
    const create = makeCreateRecurrence({
        findSpaceAccess: findSpaceAccess(access),
        runInTransaction: async (work) => {
            const result = await work(tx);
            committed = true;
            return result;
        },
    });
    return { calls, isCommitted: () => committed, run: () => create(session, data) };
}

describe("createRecurrence", () => {
    it("resolve a subcategoria e cria a recorrência no contexto da sessão, na mesma transação", async () => {
        const { calls, run, isCommitted } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 900, name: "Aluguel" } });
        expect(calls).toEqual([["resolve", 100], ["create", { ...data, contextId: 100, subcategoryId: 11 }]]);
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
