import { describe, expect, it } from "vitest";
import { parseOperationSeed } from "./operation-seed-params.schema";

describe("parseOperationSeed", () => {
    it("lê os campos válidos", () => {
        expect(parseOperationSeed({ nature: "PAY", accountId: "3", accountKind: "CREDIT", amount: "1500", dueDate: "2026-03-05" })).toEqual({
            nature: "PAY", accountId: 3, accountKind: "CREDIT", amount: 1500, dueDate: "2026-03-05",
        });
    });

    it("ignora o campo estragado sem derrubar os outros", () => {
        expect(parseOperationSeed({ nature: "XX", accountId: "abc", amount: "-5", dueDate: "ontem", description: "Mercado" })).toEqual({ description: "Mercado" });
    });

    it("sem parâmetros, seed vazio", () => {
        expect(parseOperationSeed({})).toEqual({});
    });

    it("com parâmetro repetido, vale o primeiro", () => {
        expect(parseOperationSeed({ nature: ["RECEIVE", "PAY"] })).toEqual({ nature: "RECEIVE" });
    });
});
