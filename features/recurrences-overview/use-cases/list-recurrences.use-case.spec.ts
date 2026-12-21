import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeListRecurrences } from "./list-recurrences.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const pageRequest = { page: 2, pageSize: 10 };
const page = { items: [], total: 0, page: 2, pageSize: 10, totalPages: 0 };

function setup(access: Access = "ok") {
    const calls: unknown[] = [];
    const list = makeListRecurrences({
        findSpaceAccess: findSpaceAccess(access),
        listRecurrences: async (...args) => {
            calls.push(args);
            return page as never;
        },
    });
    return { calls, run: () => list(session, { pageRequest, filters: { q: "luz" } as never }) };
}

describe("listRecurrences", () => {
    it("consulta a página com os filtros no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: page });
        expect(calls).toEqual([[100, pageRequest, { q: "luz" }]]);
    });

    it.each(["no-permission", "not-member"] as const)("recusa: %s", async (access) => {
        const { calls, run } = setup(access);
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });
});
