import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeGetFormOptions } from "./get-form-options.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const category = { id: 1, name: "Casa", icon: null, color: null };

function setup(access: Access = "ok") {
    const calls: number[] = [];
    const getFormOptions = makeGetFormOptions({
        findSpaceAccess: findSpaceAccess(access),
        listActiveCategoryOptions: async (contextId) => (calls.push(contextId), [category]),
        listActiveSubcategoryOptions: async (contextId) => (calls.push(contextId), []),
        listActiveWallets: async (contextId) => (calls.push(contextId), []),
        listActiveCards: async (contextId) => (calls.push(contextId), []),
    });
    return { calls, run: () => getFormOptions(session) };
}

describe("getFormOptions", () => {
    it("devolve contas, categorias e subcategorias do contexto", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { accounts: [], categories: [category], subcategories: [] } });
        expect(calls).toEqual([100, 100, 100, 100]);
    });

    it.each(["no-permission", "not-member"] as const)("recusa: %s", async (access) => {
        const { calls, run } = setup(access);
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });
});
