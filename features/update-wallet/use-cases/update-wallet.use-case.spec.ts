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

import { UpdateWalletUseCase } from "./update-wallet.use-case";

type Stored = { id: number; name: string; contextId: number; isArchived: boolean } | null;
const wallet = (isArchived: boolean): Stored => ({ id: 7, name: "Nubank", contextId: 10, isArchived });

function setup({ access = "ok" as Access, stored = wallet(false), fails = false } = {}) {
    const reads: unknown[] = [];
    const writes: unknown[] = [];
    const repository = {
        findByIdAndContextId: async (...args: unknown[]) => {
            if (fails) throw new Error("conexão recusada");
            reads.push(args);
            return stored;
        },
        update: async (...args: unknown[]) => {
            writes.push(args);
            return { id: 7, name: "Nubank" };
        },
    };
    const useCase = new UpdateWalletUseCase(repository as never, accessProvider(access, "canManageBalances") as never);
    return { reads, writes, run: () => useCase.execute({ session, data: { id: 7, name: "Itaú" } }) };
}

describe("updateWallet", () => {
    it("grava na carteira do contexto da sessão", async () => {
        const { run, reads, writes } = setup();
        assert.deepEqual(await run(), { success: true, data: { id: 7, name: "Nubank" } });
        assert.deepEqual(reads, [[7, 10]]);
        assert.deepEqual(writes, [[7, 10, { name: "Itaú" }]]);
    });

    it("sem permissão não lê nem grava", async () => {
        const { run, reads, writes } = setup({ access: "no-permission" });
        assert.deepEqual(await run(), { success: false, error: "Sem permissão para gerenciar as carteiras deste contexto!" });
        assert.deepEqual([reads, writes], [[], []]);
    });

    it("sem vínculo com o espaço não lê nem grava", async () => {
        const { run, reads, writes } = setup({ access: "not-member" });
        assert.equal((await run()).success, false);
        assert.deepEqual([reads, writes], [[], []]);
    });

    it("carteira inexistente", async () => {
        const { run, writes } = setup({ stored: null });
        assert.deepEqual(await run(), { success: false, error: "Carteira não encontrada." });
        assert.deepEqual(writes, []);
    });

    it("carteira no estado errado não é gravada", async () => {
        const { run, writes } = setup({ stored: wallet(true) });
        assert.deepEqual(await run(), { success: false, error: "Não é possível editar uma carteira arquivada." });
        assert.deepEqual(writes, []);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        assert.deepEqual(await setup({ fails: true }).run(), { success: false, error: INTERNAL });
    });
});
