import { describe, expect, it } from "vitest";
import { CardProfileSearchParamsSchema } from "./card-profile-search-params.schema";

describe("CardProfileSearchParamsSchema", () => {
    it("o ciclo só vale com início e fim válidos e em ordem", () => {
        const range = (from: string, to: string) => CardProfileSearchParamsSchema.parse({ from, to }).range;
        expect(range("2026-01-01", "2026-01-31")).toEqual({ from: "2026-01-01", to: "2026-01-31" });
        expect(range("2026-02-01", "2026-01-31")).toBeUndefined();
        expect(range("ontem", "2026-01-31")).toBeUndefined();
    });

    it("campo inválido é ignorado e a paginação cai no padrão", () => {
        const parsed = CardProfileSearchParamsSchema.parse({ page: "x", direction: "SIDE", types: "PURCHASE,?" });
        expect(parsed.pageRequest).toEqual({ page: 1, pageSize: 10 });
        expect(parsed.filter.direction).toBeUndefined();
        expect(parsed.filter.types).toEqual(["PURCHASE"]);
    });
});
