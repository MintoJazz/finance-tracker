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

import { makeCreateWallet } from "./create-wallet.use-case";

function setup({ access = "ok" as Access, fails = false } = {}) {
    const writes: unknown[] = [];
    const createWallet = makeCreateWallet({
        findSpaceAccess: findSpaceAccess(access),
        create: async (data) => {
            if (fails) throw new Error("conexão recusada");
            writes.push(data);
            return { id: 7, name: data.name };
        },
    });
    return { writes, run: () => createWallet(session, { name: "Nubank" }) };
}

describe("createWallet", () => {
    it("cria no contexto da sessão", async () => {
        const { run, writes } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 7, name: "Nubank" } });
        expect(writes).toEqual([{ contextId: 10, name: "Nubank" }]);
    });

    it("sem permissão não grava e diz por quê", async () => {
        const { run, writes } = setup({ access: "no-permission" });
        expect(await run()).toEqual({ success: false, error: "Sem permissão para criar carteiras neste contexto!" });
        expect(writes).toEqual([]);
    });

    it("sem vínculo com o espaço não grava", async () => {
        const { run, writes } = setup({ access: "not-member" });
        expect((await run()).success).toBe(false);
        expect(writes).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        expect(await setup({ fails: true }).run()).toEqual({ success: false, error: INTERNAL });
    });
});
