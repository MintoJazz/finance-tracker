import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeGetRecurrence } from "./get-recurrence.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = "ok" as Access, stored = { id: 42, name: "Academia" } as object | null } = {}) {
    const calls: unknown[] = [];
    const get = makeGetRecurrence({
        findSpaceAccess: findSpaceAccess(access),
        findRecurrenceById: async (...args) => {
            calls.push(args);
            return stored as never;
        },
    });
    return { calls, run: () => get(session, 42) };
}

describe("getRecurrence", () => {
    it("busca no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 42, name: "Academia" } });
        expect(calls).toEqual([[42, 100]]);
    });

    it("devolve null quando não existe no contexto", async () => {
        expect(await setup({ stored: null }).run()).toEqual({ success: true, data: null });
    });

    it("não consulta sem permissão", async () => {
        const { calls, run } = setup({ access: "no-permission" });
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });
});
