import { describe, expect, it } from "vitest";
import { compileOperation } from "../compiler";
import { keepStepWith } from "../flow";
import { composeDraftSchema } from "../schema";
import { INTENT_RULES } from ".";
import type { DraftShape } from "./intent.types";
import { setOneTimeAmountRule } from "./set-one-time-amount";

const draft = (intents: object, amount?: unknown) => ({ nature: "PAY", base: { dueDate: "2027-01-15", description: "Conserto", amount }, categoryId: null, subcategoryId: null, intents });
const schema = composeDraftSchema(INTENT_RULES);
const on = { CREATE_ONE_TIME: {}, SET_ONE_TIME_AMOUNT: {} };
const amountOf = (input: unknown) => compileOperation(schema.parse(input) as DraftShape, INTENT_RULES).nodes[0].input.amount;

describe("setOneTimeAmountRule", () => {
    it("desligada, o acordo nasce sem valor, e o que tiver ficado no rascunho não vale", () => {
        for (const amount of [undefined, 0, 85000]) expect(amountOf(draft({ CREATE_ONE_TIME: {} }, amount))).toBeNull();
    });

    it("ligada, exige o valor", () => {
        expect(schema.safeParse(draft(on, 0)).error?.issues[0]).toMatchObject({ path: ["base", "amount"], message: "O valor deve ser maior que zero" });
        expect(amountOf(draft(on, 85000))).toBe(85000);
    });

    it("o lançamento simples continua exigindo o valor, e a opção só existe no pontual", () => {
        const simple = { ...draft({}), base: { ...draft({}).base, accountId: 10, accountKind: "WALLET" }, categoryId: 1, subcategoryId: 2 };
        expect(schema.safeParse(simple).error?.issues[0].path).toEqual(["base", "amount"]);
        const alone = { ...simple, base: { ...simple.base, amount: 100 }, intents: { SET_ONE_TIME_AMOUNT: {} } };
        expect(schema.safeParse(alone).error?.issues[0].message).toContain("depende");
    });

    it("já liga junto para quem tinha digitado o valor", () => {
        expect([85000, 0, undefined].map((amount) => setOneTimeAmountRule.startsWith?.({ base: { amount } as never }))).toEqual([true, false, false]);
    });

    it("quem vira pontual na tela do valor continua nela", () => {
        const keep = (intents: Record<string, unknown>, parts?: ("account" | "amount")[]) => keepStepWith({ intents }, "CREATE_ONE_TIME", { id: "step", order: 1, parts }, INTENT_RULES);
        expect(keep({ CREATE_ONE_TIME: {} }, ["amount"])).toEqual({ SET_ONE_TIME_AMOUNT: {} });
        expect(keep({ CREATE_ONE_TIME: {} }, ["account", "amount"])).toEqual({ SET_ONE_TIME_AMOUNT: {} });
        expect(keep({ CREATE_ONE_TIME: {} }, ["account"])).toEqual({ SUGGEST_PAYMENT_METHOD: {} });
        expect(keep({ CREATE_ONE_TIME: {}, SUGGEST_PAYMENT_METHOD: {} }, ["account", "amount"])).toEqual({});
        expect(keep({ CREATE_ONE_TIME: {} })).toEqual({});
    });
});
