import { beforeEach, describe, expect, it, vi } from "vitest";

const session = { partyId: 3, contextId: 10 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access) => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

import { makeListArchivedWallets } from "./list-archived-wallets.use-case";

const page = { data: [], total: 0, unfilteredTotal: 0, pageIndex: 0, pageSize: 10, pageCount: 0 };
const pageRequest = { page: 1, pageSize: 10 };

function setup({ access = "ok" as Access, fails = false } = {}) {
    const calls: unknown[] = [];
    const list = makeListArchivedWallets({
        findSpaceAccess: findSpaceAccess(access),
        listWalletsByContextId: async (...args) => {
            if (fails) throw new Error("conexão recusada");
            calls.push(args);
            return page;
        },
    });
    return { calls, run: () => list(session, pageRequest) };
}

describe("makeListArchivedWallets", () => {
    it("lista no contexto da sessão, com a paginação e o filtro da tela", async () => {
        const { run, calls } = setup();
        expect(await run()).toEqual({ success: true, data: page });
        expect(calls).toEqual([[10, pageRequest, { archivedOnly: true }]]);
    });

    it("sem permissão não consulta", async () => {
        const { run, calls } = setup({ access: "no-permission" });
        expect(await run()).toEqual({ success: false, error: "Sem permissão para visualizar as carteiras deste contexto!" });
        expect(calls).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        expect(await setup({ fails: true }).run()).toEqual({ success: false, error: INTERNAL });
    });
});
