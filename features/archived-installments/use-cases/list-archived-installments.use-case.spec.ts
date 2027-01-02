import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeListArchivedInstallments } from "./list-archived-installments.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup(access: Access = "ok") {
    const calls: unknown[] = [];
    const list = makeListArchivedInstallments({
        findSpaceAccess: findSpaceAccess(access),
        listArchivedInstallments: async (contextId) => {
            calls.push(contextId);
            return [];
        },
    });
    return { calls, run: () => list(session) };
}

describe("listArchivedInstallments", () => {
    it("lista os arquivados do contexto da sessão", async () => {
        const { calls, run } = setup();
        expect(await run()).toEqual({ success: true, data: [] });
        expect(calls).toEqual([100]);
    });

    it("recusa sem permissão", async () => {
        const { calls, run } = setup("no-permission");
        expect((await run()).success).toBe(false);
        expect(calls).toEqual([]);
    });
});
