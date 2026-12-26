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
