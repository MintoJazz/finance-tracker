import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeRestoreRecurrence } from "./restore-recurrence.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = "ok" as Access, record = { isArchived: true } as { isArchived: boolean } | null } = {}) {
    const calls: unknown[] = [];
    const restore = makeRestoreRecurrence({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async () => record && { id: 3, name: "Aluguel", isActive: true, ...record },
        restore: async (...args) => {
            calls.push(args);
            return { id: 3, name: "Aluguel" };
        },
    });
    return { calls, run: () => restore(session, { id: 3 }) };
}

describe("restoreRecurrence", () => {
    it("restaura a arquivada no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect((await run()).success).toBe(true);
        expect(calls).toEqual([[3, 100]]);
    });

    it.each([
        ["inexistente", { record: null }, "Recorrência não encontrada."],
        ["não arquivada", { record: { isArchived: false } }, "Esta recorrência não está arquivada."],
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
    ])("não restaura: %s", async (_, options, message) => {
        const { calls, run } = setup(options);
        expect(await run()).toEqual({ success: false, error: message });
        expect(calls).toEqual([]);
    });
});
