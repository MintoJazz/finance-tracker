import { describe, expect, it } from "vitest";
import { operationHref } from "./href";

describe("operationHref", () => {
    it("sem seed, o caminho puro", () => {
        expect(operationHref()).toBe("/operations/new");
    });

    it("leva só o que o seed traz", () => {
        expect(operationHref({ nature: "PAY", accountId: 3, accountKind: "CREDIT" })).toBe("/operations/new?nature=PAY&accountId=3&accountKind=CREDIT");
    });
});

describe("operationHref com base", () => {
    it("escreve a base como JSON num parâmetro só", () => {
        const kind = { key: "QUALQUER", slice: { alvo: { id: 3, nome: "a&b=c" } } };
        const url = new URL(operationHref({ nature: "PAY", kind }), "http://localhost");
        expect([...url.searchParams.keys()]).toEqual(["nature", "kind"]);
        expect(JSON.parse(url.searchParams.get("kind")!)).toEqual(kind);
    });
});
