import { describe, expect, it } from "vitest";
import { replacedParts } from "../base-parts";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from ".";
import { suggestPaymentMethodRule } from "./suggest-payment-method";

const base = { amount: 85000, dueDate: "2027-01-15", description: "Conserto" };
const draft = (intents: object, account: object = {}) => ({ nature: "PAY", base: { ...base, ...account }, categoryId: null, subcategoryId: null, intents });
const isAsked = (intents: Record<string, unknown>) => !replacedParts({ intents }, INTENT_RULES).has("account");
const schema = composeDraftSchema(INTENT_RULES);
const on = { CREATE_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {} };

describe("suggestPaymentMethodRule", () => {
    it("traz de volta o meio de pagamento que o pontual adia; o lançamento simples sempre o pede", () => {
        expect(isAsked({})).toBe(true);
        expect(isAsked({ CREATE_ONE_TIME: {} })).toBe(false);
        expect(isAsked(on)).toBe(true);
    });

    it("ligada, exige escolher; desligada, o que tiver ficado no rascunho não vale", () => {
        expect(schema.safeParse(draft(on)).error?.issues[0].path).toEqual(["base", "accountId"]);
        expect(schema.safeParse(draft(on, { accountId: 10, accountKind: "WALLET" })).success).toBe(true);
        for (const account of [{}, { accountId: null, accountKind: null }, { accountId: 10 }, { accountId: 10, accountKind: "WALLET" }]) {
            const result = schema.parse(draft({ CREATE_ONE_TIME: {} }, account));
            expect([result.base.accountId, result.base.accountKind]).toEqual([undefined, undefined]);
        }
    });

    it("um cartão não recebe, com a opção ligada", () => {
        expect(schema.safeParse({ ...draft(on, { accountId: 20, accountKind: "CREDIT" }), nature: "RECEIVE" }).error?.issues[0].message).toMatch(/não é permitido/);
    });

    it("só existe no pontual", () => {
        const { error } = schema.safeParse({ ...draft({ SUGGEST_PAYMENT_METHOD: {} }, { accountId: 10, accountKind: "WALLET" }), categoryId: 1, subcategoryId: 2 });
        expect(error?.issues[0].message).toContain("depende");
    });

    it("já liga junto para quem tinha escolhido a conta", () => {
        expect(suggestPaymentMethodRule.startsWith?.({ base: { accountId: 10 } as never })).toBe(true);
        expect(suggestPaymentMethodRule.startsWith?.({ base: { accountId: null } as never })).toBe(false);
        expect(suggestPaymentMethodRule.startsWith?.({})).toBe(false);
    });
});
