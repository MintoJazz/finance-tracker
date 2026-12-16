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

import { makeRestoreWallet } from "./restore-wallet.use-case";

const wallet = (isArchived: boolean) => ({ id: 7, name: "Nubank", contextId: 10, isArchived });

function setup({
    access = "ok" as Access,
    stored = wallet(true) as ReturnType<typeof wallet> | null,
    fails = false,
} = {}) {
    const reads: unknown[] = [];
    const writes: unknown[] = [];
    const restoreWallet = makeRestoreWallet({
        findSpaceAccess: findSpaceAccess(access),
        findByIdAndContextId: async (...args) => {
            if (fails) throw new Error("conexão recusada");
            reads.push(args);
            return stored;
        },
        restore: async (...args) => {
            writes.push(args);
            return { id: 7, name: "Nubank" };
        },
    });
    return { reads, writes, run: () => restoreWallet(session, { id: 7 }) };
}

describe("restoreWallet", () => {
    it("grava na carteira do contexto da sessão", async () => {
        const { run, reads, writes } = setup();
        expect(await run()).toEqual({ success: true, data: { id: 7, name: "Nubank" } });
        expect(reads).toEqual([[7, 10]]);
        expect(writes).toEqual([[7, 10]]);
    });

    it("sem permissão não lê nem grava", async () => {
        const { run, reads, writes } = setup({ access: "no-permission" });
        expect(await run()).toEqual({ success: false, error: "Sem permissão para gerenciar as carteiras deste contexto!" });
        expect([reads, writes]).toEqual([[], []]);
    });

    it("sem vínculo com o espaço não lê nem grava", async () => {
        const { run, reads, writes } = setup({ access: "not-member" });
        expect((await run()).success).toBe(false);
        expect([reads, writes]).toEqual([[], []]);
    });

    it("carteira inexistente", async () => {
        const { run, writes } = setup({ stored: null });
        expect(await run()).toEqual({ success: false, error: "Carteira não encontrada." });
        expect(writes).toEqual([]);
    });

    it("carteira no estado errado não é gravada", async () => {
        const { run, writes } = setup({ stored: wallet(false) });
        expect(await run()).toEqual({ success: false, error: "Esta carteira não está arquivada." });
        expect(writes).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        expect(await setup({ fails: true }).run()).toEqual({ success: false, error: INTERNAL });
    });
});
