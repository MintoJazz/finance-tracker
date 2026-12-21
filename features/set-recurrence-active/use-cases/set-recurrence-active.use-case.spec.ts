import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeSetRecurrenceActive } from "./set-recurrence-active.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = "ok" as Access, record = {} as { isArchived?: boolean } | null } = {}) {
    const calls: unknown[] = [];
    const setActive = makeSetRecurrenceActive({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async () => record && { id: 3, name: "Aluguel", isArchived: false, isActive: true, ...record },
        setActive: async (id, contextId, isActive) => {
            calls.push([id, contextId, isActive]);
            return { id: 3, name: "Aluguel", isActive };
        },
    });
    return { calls, run: (isActive: boolean) => setActive(session, { id: 3, isActive }) };
}

describe("setRecurrenceActive", () => {
    it.each([true, false])("grava isActive=%s no contexto da sessão", async (isActive) => {
        const { calls, run } = setup();
        expect((await run(isActive)).success).toBe(true);
        expect(calls).toEqual([[3, 100, isActive]]);
    });

    it.each([
        ["inexistente", { record: null }, "Recorrência não encontrada."],
        ["arquivada", { record: { isArchived: true } }, "Não é possível alterar uma recorrência arquivada."],
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
    ])("não altera: %s", async (_, options, message) => {
        const { calls, run } = setup(options);
        expect(await run(false)).toEqual({ success: false, error: message });
        expect(calls).toEqual([]);
    });
});
