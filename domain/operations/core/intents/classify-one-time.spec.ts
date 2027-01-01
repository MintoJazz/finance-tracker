import { describe, expect, it } from "vitest";
import { replacedParts } from "../base-parts";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from ".";
import { classifyOneTimeRule } from "./classify-one-time";

const draft = (intents: object, patch: object = {}) => ({ nature: "PAY", base: { amount: 85000, dueDate: "2027-01-15", description: "Conserto", accountId: 10, accountKind: "WALLET" }, categoryId: 1, subcategoryId: 77, intents, ...patch });
const isAsked = (intents: Record<string, unknown>) => !replacedParts({ intents }, INTENT_RULES).has("classification");

describe("classifyOneTimeRule", () => {
    it("traz de volta a categoria que o pontual adia; o lançamento simples sempre a pede", () => {
        expect(isAsked({})).toBe(true);
        expect(isAsked({ CREATE_ONE_TIME: {} })).toBe(false);
        expect(isAsked({ CREATE_ONE_TIME: {}, CLASSIFY_ONE_TIME: {} })).toBe(true);
    });

    it("só existe no pontual", () => {
        const { error } = composeDraftSchema(INTENT_RULES).safeParse(draft({ CLASSIFY_ONE_TIME: {} }));
        expect(error?.issues[0].message).toContain("depende");
    });

    it("já liga junto para quem tinha começado a escolher a categoria", () => {
        expect(classifyOneTimeRule.startsWith?.({ categoryId: 1 })).toBe(true);
        expect(classifyOneTimeRule.startsWith?.({ newCategory: { name: "Pets", color: null, icon: null } })).toBe(true);
        expect(classifyOneTimeRule.startsWith?.({ categoryId: null })).toBe(false);
    });
});
