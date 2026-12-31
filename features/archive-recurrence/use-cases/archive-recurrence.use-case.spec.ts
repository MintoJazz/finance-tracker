import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeArchiveRecurrence } from "./archive-recurrence.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = "ok" as Access, record = {} as { isArchived?: boolean } | null, fails = false } = {}) {
    const calls: unknown[] = [];
    const archive = makeArchiveRecurrence({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async () => {
            if (fails) throw new Error("segredo");
            return record && { id: 3, name: "Aluguel", isArchived: false, isActive: true, direction: "DEBIT" as const, ...record };
        },
        archive: async (...args) => {
            calls.push(args);
            return { id: 3, name: "Aluguel" };
        },
    });
    return { calls, run: () => archive(session, { id: 3 }) };
}

describe("archiveRecurrence", () => {
    it("arquiva no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 3, name: "Aluguel" } });
        expect(calls).toEqual([[3, 100]]);
    });

    it.each([
        ["inexistente", { record: null }, "Recorrência não encontrada."],
        ["já arquivada", { record: { isArchived: true } }, "Esta recorrência já está arquivada."],
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
        ["sem vínculo", { access: "not-member" as const }, "Sem permissão para gerenciar as recorrências deste contexto!"],
        ["erro inesperado", { fails: true }, INTERNAL],
    ])("não arquiva: %s", async (_, options, message) => {
        const { calls, run } = setup(options);
        expect(await run()).toEqual({ success: false, error: message });
        expect(calls).toEqual([]);
    });
});
