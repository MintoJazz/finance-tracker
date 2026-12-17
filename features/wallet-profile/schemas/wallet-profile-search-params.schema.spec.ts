import { describe, expect, it } from "vitest";
import { WalletProfileSearchParamsSchema as schema } from "./wallet-profile-search-params.schema";

describe("WalletProfileSearchParamsSchema", () => {
    it("sem parâmetros, usa a paginação padrão e nenhum filtro", () => {
        expect(schema.parse({})).toEqual({ pageRequest: { page: 1, pageSize: 10 }, filter: {} });
    });

    it("lê paginação e filtros da URL", () => {
        expect(
            schema.parse({ page: "3", pageSize: "20", q: " mercado ", direction: "DEBIT", includeReversed: "true" }),
        ).toEqual({
            pageRequest: { page: 3, pageSize: 20 },
            filter: { q: "mercado", direction: "DEBIT", includeReversed: true },
        });
    });

    it("valor inválido cai no padrão em vez de falhar", () => {
        expect(schema.parse({ page: "abc", pageSize: "9999", direction: "LADO", types: "INEXISTENTE", q: ["a", "b"] })).toEqual({
            pageRequest: { page: 1, pageSize: 10 },
            filter: {},
        });
    });

    it("ignora período que não é data civil", () => {
        expect(schema.parse({ from: "abc", to: "2026-02-30" }).filter).toEqual({});
        expect(schema.parse({ from: "2026-02-01" }).filter).toEqual({ from: "2026-02-01" });
    });

    it("mantém só os tipos de lançamento conhecidos", () => {
        expect(schema.parse({ types: "INCOME, NADA,TRANSFER" }).filter.types).toEqual(["INCOME", "TRANSFER"]);
    });
});
