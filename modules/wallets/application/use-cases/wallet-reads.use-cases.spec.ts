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

import { GetContextWalletsUseCase } from "./get-context-wallets.use-case";
import { GetWalletByIdUseCase } from "./get-wallet-by-id.use-case";
import { GetWalletProfileUseCase } from "./get-wallet-profile.use-case";

const summary = { id: 7, name: "Nubank" };
const page = { data: [summary], total: 1, pageIndex: 0, pageSize: 10, pageCount: 1 };

function setup({ access = "ok" as Access, found = true, fails = false } = {}) {
    const calls: unknown[][] = [];
    const answer = <T>(value: T) => async (...args: unknown[]) => {
        if (fails) throw new Error("conexão recusada");
        calls.push(args);
        return value;
    };
    const queries = {
        listWalletsByContextId: answer(page),
        findWalletById: answer(found ? summary : null),
        findWalletDetailsById: answer(found ? summary : null),
    };
    const provider = accessProvider(access, "canViewBalances") as never;
    const list = new GetContextWalletsUseCase(queries as never, provider);
    const byId = new GetWalletByIdUseCase(queries as never, provider);
    const profile = new GetWalletProfileUseCase(queries as never, provider);
    return {
        calls,
        list: () => list.execute({ session, pageRequest: { page: 1, pageSize: 10 }, filter: { search: "nu" } }),
        byId: () => byId.execute({ session, walletId: 7 }),
        profile: () => profile.execute({ session, walletId: 7 }),
    };
}

describe("leituras de carteira", () => {
    it("a lista usa o contexto da sessão, a paginação e o filtro", async () => {
        const { list, calls } = setup();
        assert.deepEqual(await list(), { success: true, data: page });
        assert.deepEqual(calls, [[10, { page: 1, pageSize: 10 }, { search: "nu" }]]);
    });

    for (const read of ["byId", "profile"] as const) {
        it(`${read}: busca no contexto da sessão`, async () => {
            const s = setup();
            assert.deepEqual(await s[read](), { success: true, data: summary });
            assert.deepEqual(s.calls, [[7, 10]]);
        });

        // Forma atual: inexistente é `failure`. A migração troca por `success(null)`.
        it(`${read}: inexistente`, async () => {
            assert.deepEqual(await setup({ found: false })[read](), { success: false, error: "Carteira não encontrada." });
        });
    }

    for (const read of ["list", "byId", "profile"] as const) {
        it(`${read}: sem permissão não consulta`, async () => {
            const s = setup({ access: "no-permission" });
            assert.deepEqual(await s[read](), { success: false, error: "Sem permissão para visualizar as carteiras deste contexto!" });
            assert.deepEqual(s.calls, []);
        });

        it(`${read}: erro inesperado vira mensagem genérica`, async () => {
            assert.deepEqual(await setup({ fails: true })[read](), { success: false, error: INTERNAL });
        });
    }
});
