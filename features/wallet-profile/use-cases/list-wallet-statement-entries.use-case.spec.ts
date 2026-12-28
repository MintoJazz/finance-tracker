import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeListWalletStatementEntries } from "./list-wallet-statement-entries.use-case";

const session = { partyId: 1, contextId: 10 };
const PAGE = { data: [], total: 0, unfilteredTotal: 0, pageIndex: 1, pageSize: 10, pageCount: 0 };
const OPTIONS = [{ value: "SETTLEMENT" as const, label: "Pagamento" }];

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = true, member = true, exists = true, fails = false } = {}) {
    const calls: unknown[] = [];
    const lookups: unknown[] = [];
    const list = makeListWalletStatementEntries({
        findSpaceAccess: async () => (member ? { canViewBalances: access } : null),
        findWalletById: async (...args) => {
            lookups.push(args);
            return exists ? { id: 7 } : null;
        },
        listStatement: async (id, _page, filter) => {
            if (fails) throw new Error("detalhe interno do banco");
            calls.push({ id, filter });
            return PAGE;
        },
        statementTypeOptions: () => OPTIONS,
    });
    const run = () => list(session, { walletId: 7, pageRequest: { page: 1, pageSize: 10 }, filter: { q: "mercado" } });
    return { calls, lookups, run };
}

describe("makeListWalletStatementEntries", () => {
    it("devolve a página e as opções de tipo, procurando a carteira no contexto da sessão", async () => {
        const { run, calls, lookups } = setup();
        expect(await run()).toEqual({ success: true, data: { page: PAGE, typeOptions: OPTIONS } });
        expect(calls).toEqual([{ id: 7, filter: { q: "mercado" } }]);
        expect(lookups).toEqual([[7, 10]]);
    });

    it("recusa quem não é membro ativo do espaço", async () => {
        expect((await setup({ member: false }).run()).success).toBe(false);
    });

    it("bloqueia sem permissão de ver saldos", async () => {
        const { run, calls } = setup({ access: false });
        const result = await run();
        expect(result).toMatchObject({ success: false, error: expect.stringMatching(/permissão/i) });
        expect(calls).toEqual([]);
    });

    it("falha quando a carteira não existe no contexto", async () => {
        const { run, calls } = setup({ exists: false });
        expect(await run()).toEqual({ success: false, error: "Carteira não encontrada." });
        expect(calls).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        expect(await setup({ fails: true }).run()).toEqual({
            success: false,
            error: "Ocorreu um erro interno. Tente novamente mais tarde.",
        });
    });
});
