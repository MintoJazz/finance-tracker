import { describe, expect, it } from "vitest";
import { computePointers } from "./pointers";

describe("computePointers", () => {
    it("a conta escolhida e o tipo dela", () => {
        expect(computePointers({ base: { accountId: 4, accountKind: "CREDIT" } as never })).toMatchObject({
            account: { kind: "existing", id: 4 },
            accountKind: "CREDIT",
            counterpart: { kind: "node", nodeId: "base.classification" },
            mainEntry: null,
        });
    });

    it("sem conta, o ponteiro fica vazio", () => {
        expect(computePointers({})).toMatchObject({ account: null, accountKind: null });
    });
});
