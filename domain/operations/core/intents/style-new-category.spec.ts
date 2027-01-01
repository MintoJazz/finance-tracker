import { describe, expect, it } from "vitest";
import { compileOperation } from "../compiler";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from ".";
import type { DraftShape } from "./intent.types";

const newSubcategory = { name: "Ração", color: "#10B981", icon: "Dog" };
const draft = (intents: object) => ({ nature: "PAY", base: { amount: 4590, dueDate: "2026-03-05", description: "Ração", accountId: 10, accountKind: "WALLET" }, categoryId: 1, subcategoryId: null, newCategory: null, newSubcategory, intents });
const planOf = (intents: object) => compileOperation(composeDraftSchema(INTENT_RULES).parse(draft(intents)) as DraftShape, INTENT_RULES);

describe("styleNewCategoryRule", () => {
    it("só muda o que é pedido: o plano é o mesmo, com a cor e o ícone do rascunho", () => {
        expect(planOf({ STYLE_NEW_CATEGORY: {} })).toEqual(planOf({}));
        expect(planOf({}).nodes[0].input).toMatchObject({ newSubcategory });
    });
});
