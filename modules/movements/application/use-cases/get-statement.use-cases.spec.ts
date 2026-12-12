import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { SessionPayload } from "@/modules/auth/models/session.schema";
import { failure, success } from "@/types/result.types";
import type { Page } from "@/types/pagination.types";
import type {
    MovementListItem,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type {
    ICardLookupProvider,
    IWalletLookupProvider,
} from "../interfaces/balance-lookup-provider.interface";
import type { IWalletStatementQueries } from "../interfaces/wallet-statement-queries.interface";
import type { ICardStatementQueries } from "../interfaces/card-statement-queries.interface";
import { GetWalletStatementUseCase } from "./get-wallet-statement.use-case";
import { GetCardStatementUseCase } from "./get-card-statement.use-case";

const session = { contextId: 10, partyId: 1 } as unknown as SessionPayload;
const pageRequest = { page: 1, pageSize: 10 };

const PAGE: Page<MovementListItem> = {
    data: [],
    total: 0,
    pageIndex: 1,
    pageSize: 10,
    pageCount: 0,
};
const OPTIONS: MovementTypeOption[] = [{ value: "SETTLEMENT", label: "Pagamento" }];

interface FakeOpts {
    canViewBalances?: boolean;
    accessFail?: boolean;
    balanceExists?: boolean;
    listThrows?: boolean;
}

function makeDeps(opts: FakeOpts) {
    const calls: Array<{ id: number; filter: unknown }> = [];
    const queries: IWalletStatementQueries & ICardStatementQueries = {
        list: async (id, _page, filter) => {
            if (opts.listThrows) throw new Error("detalhe interno do banco");
            calls.push({ id, filter });
            return PAGE;
        },
        typeOptions: () => OPTIONS,
    };
    const access = {
        execute: async () =>
            opts.accessFail
                ? failure("Acesso negado")
                : success({
                      canViewBalances: opts.canViewBalances ?? true,
                      canManageBalances: true,
                  }),
    } as unknown as ISpaceAccessProvider;
    const found = opts.balanceExists === false ? null : { id: 7, name: "Conta" };
    const lookup: IWalletLookupProvider & ICardLookupProvider = {
        findWalletById: async () => found,
        findCardById: async () => found,
    };
    return { queries, access, lookup, calls };
}

const cases = [
    {
        name: "GetWalletStatementUseCase",
        notFound: /carteira não encontrada/i,
        run: (opts: FakeOpts) => {
            const d = makeDeps(opts);
            const useCase = new GetWalletStatementUseCase(d.queries, d.access, d.lookup);
            return {
                calls: d.calls,
                result: useCase.execute({
                    session,
                    walletId: 7,
                    pageRequest,
                    filter: { q: "mercado" },
                }),
            };
        },
    },
    {
        name: "GetCardStatementUseCase",
        notFound: /cartão não encontrado/i,
        run: (opts: FakeOpts) => {
            const d = makeDeps(opts);
            const useCase = new GetCardStatementUseCase(d.queries, d.access, d.lookup);
            return {
                calls: d.calls,
                result: useCase.execute({
                    session,
                    cardId: 7,
                    pageRequest,
                    filter: { q: "mercado" },
                }),
            };
        },
    },
];

for (const c of cases) {
    describe(c.name, () => {
        it("devolve a página e as opções de tipo da perspectiva", async () => {
            const { result, calls } = c.run({});
            const r = await result;
            assert.equal(r.success, true);
            if (r.success) {
                assert.deepEqual(r.data, { page: PAGE, typeOptions: OPTIONS });
            }
            assert.deepEqual(calls, [{ id: 7, filter: { q: "mercado" } }]);
        });

        it("falha quando o acesso ao espaço falha", async () => {
            const r = await c.run({ accessFail: true }).result;
            assert.equal(r.success, false);
        });

        it("bloqueia sem permissão de ver saldos", async () => {
            const { result, calls } = c.run({ canViewBalances: false });
            const r = await result;
            assert.equal(r.success, false);
            if (!r.success) assert.match(r.error, /permissão/i);
            assert.equal(calls.length, 0);
        });

        it("falha quando a conta não existe no contexto", async () => {
            const { result, calls } = c.run({ balanceExists: false });
            const r = await result;
            assert.equal(r.success, false);
            if (!r.success) assert.match(r.error, c.notFound);
            assert.equal(calls.length, 0);
        });

        it("erro inesperado vira mensagem genérica (DIR-ARQ-004)", async () => {
            const original = console.error;
            console.error = () => {};
            try {
                const r = await c.run({ listThrows: true }).result;
                assert.equal(r.success, false);
                if (!r.success) {
                    assert.doesNotMatch(r.error, /banco/);
                    assert.match(r.error, /erro interno/i);
                }
            } finally {
                console.error = original;
            }
        });
    });
}
