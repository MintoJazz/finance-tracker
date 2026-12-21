import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeGetInstallment } from "./get-installment.use-case";

const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";

const findSpaceAccess = (access: Access) => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

function setup({ access = "ok" as Access, stored = { id: 42, name: "Notebook", isArchived: false, consolidatedInstallments: 0, totalInstallments: 3, type: "MONTHLY" } as object | null } = {}) {
    const calls: unknown[] = [];
    const get = makeGetInstallment({
        findSpaceAccess: findSpaceAccess(access),
        findInstallmentById: async (...args) => {
            calls.push(args);
            return stored as never;
        },
    });
    return { calls, run: () => get(session, 42) };
}

describe("getInstallment", () => {
    it("busca no contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 42, name: "Notebook", isArchived: false, consolidatedInstallments: 0, totalInstallments: 3, type: "MONTHLY" } });
        expect(calls).toEqual([[42, 100]]);
    });

    it("devolve null quando não existe no contexto", async () => {
        expect(await setup({ stored: null }).run()).toEqual({ success: true, data: null });
    });

    it("não consulta sem permissão nem sem vínculo", async () => {
        for (const access of ["no-permission", "not-member"] as const) {
            const { calls, run } = setup({ access });
            expect((await run()).success).toBe(false);
            expect(calls).toEqual([]);
        }
    });

    it("devolve null quando não aceita a operação", async () => {
        for (const change of [{ isArchived: true }, { consolidatedInstallments: 3 }, { type: "INVOICE" }]) {
            const stored = { ...{ id: 42, name: "Notebook", isArchived: false, consolidatedInstallments: 0, totalInstallments: 3, type: "MONTHLY" }, ...change };
            expect(await setup({ stored }).run()).toEqual({ success: true, data: null });
        }
    });
});
