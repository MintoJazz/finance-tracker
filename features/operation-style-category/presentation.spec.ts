import { describe, expect, it } from "vitest";
import { interpretFlow, reconcileIntents, type FlowDraft, type IntentFlow } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import { styleNewCategoryExtension } from "./presentation";

const FLOW: IntentFlow = { key: styleNewCategoryExtension.key, ...styleNewCategoryExtension.flow };
const NEW = { name: "Ração", color: null, icon: null };
const draft = (patch: Partial<FlowDraft> = {}): FlowDraft => ({ nature: "PAY", base: {}, intents: {}, categoryId: 1, subcategoryId: null, newCategory: null, newSubcategory: NEW, ...patch });
const offers = (patch?: Partial<FlowDraft>) => interpretFlow(draft(patch), [{ id: "classification", order: 1 }], [FLOW], INTENT_RULES).offers;

describe("opção de cor e ícone", () => {
    it("aparece só para quem está criando uma categoria ou subcategoria", () => {
        expect(offers()).toEqual({ classification: ["STYLE_NEW_CATEGORY"] });
        expect(offers({ subcategoryId: 2, newSubcategory: null })).toEqual({});
    });

    it("não aparece no pontual sem categoria, e volta com ela", () => {
        expect(offers({ intents: { CREATE_ONE_TIME: {} } })).toEqual({});
        expect(offers({ intents: { CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} } })).toEqual({ classification: ["STYLE_NEW_CATEGORY"] });
    });

    it("desliga sozinha quando a categoria escolhida já existe", () => {
        const { intents } = reconcileIntents(draft({ subcategoryId: 2, newSubcategory: null, intents: { STYLE_NEW_CATEGORY: {} } }), [FLOW], INTENT_RULES);
        expect(intents).toEqual({ STYLE_NEW_CATEGORY: null });
    });
});
