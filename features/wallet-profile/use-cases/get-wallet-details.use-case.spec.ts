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

import { makeGetWalletDetails } from "./get-wallet-details.use-case";

const found = {
    id: 7, name: "Nubank", icon: null, color: null, amount: 0,
    lastActivityAt: null, isArchived: false, createdAt: new Date("2026-01-01T12:00:00Z"),
};

function setup({ access = "ok" as Access, exists = true, fails = false } = {}) {
    const calls: unknown[] = [];
    const get = makeGetWalletDetails({
        findSpaceAccess: findSpaceAccess(access),
        findWalletDetailsById: async (...args) => {
            if (fails) throw new Error("conexão recusada");
            calls.push(args);
            return exists ? found : null;
        },
    });
    return { calls, run: () => get(session, 7) };
}

describe("makeGetWalletDetails", () => {
    it("busca no contexto da sessão", async () => {
        const { run, calls } = setup();
        expect(await run()).toEqual({ success: true, data: found });
        expect(calls).toEqual([[7, 10]]);
    });

    it("inexistente é sucesso com null, para a page responder 404", async () => {
        expect(await setup({ exists: false }).run()).toEqual({ success: true, data: null });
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
