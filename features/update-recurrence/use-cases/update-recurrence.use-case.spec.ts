import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UpdateRecurrenceInput } from "../schemas/update-recurrence.schema";
import { makeUpdateRecurrence, type UpdateRecurrenceTx } from "./update-recurrence.use-case";

const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const data: UpdateRecurrenceInput = {
    id: 900,
    name: "Aluguel novo",
    categoryId: 1,
    newCategory: null,
    subcategoryId: 11,
    newSubcategory: null,
};

function setup({ access = "ok" as Access, record = {} as { isArchived?: boolean } | null } = {}) {
    const calls: unknown[] = [];
    const tx: UpdateRecurrenceTx = {
        findByIdAndContextId: async () => record && { id: 900, name: "Aluguel", isArchived: false, isActive: true, ...record },
        resolveSubcategoryId: async (contextId) => (calls.push(["resolve", contextId]), 11),
        update: async (...args) => {
            calls.push(["update", ...args]);
            return { id: 900, name: args[2].name };
        },
    };
    const update = makeUpdateRecurrence({ findSpaceAccess: findSpaceAccess(access), runInTransaction: (work) => work(tx) });
    return { calls, run: () => update(session, data) };
}

describe("updateRecurrence", () => {
    it("renomeia e reclassifica no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 900, name: "Aluguel novo" } });
        expect(calls).toEqual([["resolve", 100], ["update", 900, 100, { name: "Aluguel novo", subcategoryId: 11 }]]);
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
