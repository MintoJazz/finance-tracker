import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";

const session = { partyId: 3, contextId: 10 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

function accessProvider(access: Access, permission: string) {
    return {
        execute: async () =>
            access === "not-member"
                ? { success: false as const, error: "sem vínculo" }
                : { success: true as const, data: { canViewBalances: access === "ok", canManageBalances: access === "ok", [permission]: access === "ok" } },
    };
}
mock.method(console, "warn", () => {});
mock.method(console, "error", () => {});

import { CreateWalletUseCase } from "./create-wallet.use-case";

function setup({ access = "ok" as Access, fails = false } = {}) {
    const writes: unknown[] = [];
    const create = async (data: { contextId: number; name: string }) => {
        if (fails) throw new Error("conexão recusada");
        writes.push(data);
        return { id: 7, name: data.name };
    };
    const useCase = new CreateWalletUseCase({ create } as never, accessProvider(access, "canManageBalances") as never);
    return { writes, run: () => useCase.execute({ session, data: { name: "Nubank" } }) };
}

describe("createWallet", () => {
    it("cria no contexto da sessão", async () => {
        const { run, writes } = setup();
        assert.deepEqual(await run(), { success: true, data: { id: 7, name: "Nubank" } });
        assert.deepEqual(writes, [{ contextId: 10, name: "Nubank" }]);
    });

    it("sem permissão não grava e diz por quê", async () => {
        const { run, writes } = setup({ access: "no-permission" });
        assert.deepEqual(await run(), { success: false, error: "Sem permissão para criar carteiras neste contexto!" });
        assert.deepEqual(writes, []);
    });

    it("sem vínculo com o espaço não grava", async () => {
        const { run, writes } = setup({ access: "not-member" });
        assert.equal((await run()).success, false);
        assert.deepEqual(writes, []);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        assert.deepEqual(await setup({ fails: true }).run(), { success: false, error: INTERNAL });
    });
});
