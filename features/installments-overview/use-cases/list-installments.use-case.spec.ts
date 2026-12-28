import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeListInstallments } from "./list-installments.use-case";

const session = { partyId: 5, contextId: 100 };
const input = { pageRequest: { page: 2, pageSize: 10 }, filters: { status: "OVERDUE" as const } };
const page = { data: [], total: 0, unfilteredTotal: 0, pageIndex: 1, pageSize: 10, pageCount: 0 };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ allowed = true, fails = false } = {}) {
    const calls: unknown[] = [];
    const list = makeListInstallments({
        findSpaceAccess: async () => ({ canViewBalances: allowed }),
        listInstallments: async (...args) => {
            calls.push(args);
            if (fails) throw new Error("conexão recusada");
            return page;
        },
    });
    return { calls, run: () => list(session, input) };
}

describe("listInstallments", () => {
    it("repassa contexto, página e filtros", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: page });
        expect(calls).toEqual([[100, input.pageRequest, input.filters]]);
    });

    it("não consulta sem permissão", async () => {
        const { calls, run } = setup({ allowed: false });
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });

    it("não vaza a mensagem de um erro inesperado", async () => {
        const result = await setup({ fails: true }).run();
        expect(result.success).toBe(false);
        expect(result.error).not.toContain("conexão");
    });
});
