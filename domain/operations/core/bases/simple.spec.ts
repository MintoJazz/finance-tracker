import { describe, expect, it } from "vitest";
import { compileOperation } from "../compiler";
import { INTENT_RULES } from "../intents";
import type { DraftShape } from "../intents/intent.types";

const validDraft = (): DraftShape => ({
    nature: "PAY",
    base: { accountId: 10, accountKind: "WALLET", amount: 4590, dueDate: "2026-03-05", description: "Padaria" },
    categoryId: 1,
    subcategoryId: 2,
    newCategory: null,
    newSubcategory: null,
    intents: {},
});

const plan = (draft: Parameters<typeof compileOperation>[0]) => compileOperation(draft, INTENT_RULES).nodes.map(({ id }) => id);

describe("simpleBase", () => {
    it("grava a classificação e o lançamento", () => {
        expect(plan(validDraft())).toEqual(["base.classification", "base.entry"]);
    });

    it("dizer SIMPLE é o mesmo que não dizer a base", () => {
        expect(compileOperation({ ...validDraft(), kind: { key: "SIMPLE" } }, INTENT_RULES)).toEqual(compileOperation(validDraft(), INTENT_RULES));
    });
});
