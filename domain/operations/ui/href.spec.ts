import { describe, expect, it } from "vitest";
import { operationHref } from "./href";

describe("operationHref", () => {
    it("sem seed, o caminho puro", () => {
        expect(operationHref()).toBe("/operations/new");
    });

    it("leva só o que o seed traz", () => {
        expect(operationHref({ nature: "PAY", accountId: 3, accountKind: "CREDIT" })).toBe("/operations/new?nature=PAY&accountId=3&accountKind=CREDIT");
    });

    it("aceita outro caminho base (a rota de prova)", () => {
        expect(operationHref({ nature: "RECEIVE" }, "/operations-proof/new")).toBe("/operations-proof/new?nature=RECEIVE");
    });
});
