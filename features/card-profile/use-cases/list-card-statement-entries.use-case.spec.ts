import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeListCardStatementEntries } from "./list-card-statement-entries.use-case";

const session = { partyId: 3, contextId: 10 };
const page = { data: [], total: 0, unfilteredTotal: 0, pageIndex: 0, pageSize: 10, pageCount: 0 };
const typeOptions = [{ value: "SETTLEMENT" as const, label: "Pagamento" }];

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ canViewBalances = true, found = true, fails = false } = {}) {
    const reads: unknown[] = [];
    const list = makeListCardStatementEntries({
        findSpaceAccess: async () => ({ canViewBalances }),
        findCardById: async () => (found ? { id: 7 } : null),
        listStatement: async (id, _page, filter) => {
            if (fails) throw new Error("detalhe interno do banco");
            reads.push({ id, filter });
            return page;
        },
        statementTypeOptions: () => typeOptions,
    });
    return {
        reads,
        run: () => list(session, { cardId: 7, pageRequest: { page: 1, pageSize: 10 }, filter: { q: "mercado" } }),
    };
}

describe("listCardStatementEntries", () => {
    it("devolve a página e as opções de tipo da perspectiva", async () => {
        const { run, reads } = setup();
        expect(await run()).toEqual({ success: true, data: { page, typeOptions } });
        expect(reads).toEqual([{ id: 7, filter: { q: "mercado" } }]);
    });

    it("sem permissão não lê", async () => {
        const { run, reads } = setup({ canViewBalances: false });
        expect((await run()).success).toBe(false);
        expect(reads).toEqual([]);
    });

    it("cartão de outro contexto não lê o extrato", async () => {
        const { run, reads } = setup({ found: false });
        expect(await run()).toEqual({ success: false, error: "Cartão não encontrado." });
        expect(reads).toEqual([]);
    });

    it("erro inesperado vira mensagem genérica", async () => {
        expect(await setup({ fails: true }).run()).toEqual({
            success: false,
            error: "Ocorreu um erro interno. Tente novamente mais tarde.",
        });
    });
});
