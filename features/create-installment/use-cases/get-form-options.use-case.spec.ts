import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeGetFormOptions } from "./get-form-options.use-case";

const session = { partyId: 5, contextId: 100 };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

function setup(allowed = true) {
    const calls: [string, number][] = [];
    const getFormOptions = makeGetFormOptions({
        findSpaceAccess: async () => ({ canViewBalances: allowed }),
        listActiveCategoryOptions: async (contextId) => { calls.push(["listActiveCategoryOptions", contextId]); return []; },
        listActiveSubcategoryOptions: async (contextId) => { calls.push(["listActiveSubcategoryOptions", contextId]); return []; },
        listActiveWallets: async (contextId) => { calls.push(["listActiveWallets", contextId]); return []; },
        listActiveCards: async (contextId) => { calls.push(["listActiveCards", contextId]); return []; },
        listUnitemizedInvoices: async (contextId) => { calls.push(["listUnitemizedInvoices", contextId]); return new Map(); },
    });
    return { calls, run: () => getFormOptions(session) };
}

describe("getFormOptions", () => {
    it("lê as opções do contexto da sessão", async () => {
        const { calls, run } = setup();
        expect((await run()).success).toBe(true);
        expect(calls.map(([, contextId]) => contextId)).toEqual(Array(5).fill(100));
    });

    it("não consulta sem permissão", async () => {
        const { calls, run } = setup(false);
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });
});
