import { z } from "zod";
import { INTENT_RULES, type IntentRule } from "./intents";
import { describe, expect, it } from "vitest";
import { buildInitialDraft } from "./initial-draft";
import type { OperationOptions } from "../models/operation-options.schema";

const options: OperationOptions = {
    accounts: [
        { id: 10, name: "Carteira", kind: "WALLET", subtitle: "", balance: 0, icon: null, color: null },
        { id: 20, name: "Cartão", kind: "CREDIT", subtitle: "", balance: 0, icon: null, color: null },
    ],
    categories: [{ id: 1, name: "Mercado", icon: null, color: null }],
    subcategories: [{ id: 2, name: "Feira", icon: null, color: null, parentId: 1, parentName: "Mercado" }],
};

describe("buildInitialDraft", () => {
    it("sem seed: pagar, vencimento hoje, nada escolhido", () => {
        const draft = buildInitialDraft({}, options, "2026-12-22", INTENT_RULES);
        expect(draft).toMatchObject({ nature: "PAY", base: { dueDate: "2026-12-22", description: "" }, intents: {} });
        expect(draft.base?.accountId).toBeUndefined();
    });

    it("o vencimento padrão é o dia recebido (local), não um instante UTC", () => {
        expect(buildInitialDraft({}, options, "2026-12-22", INTENT_RULES).base?.dueDate).toBe("2026-12-22");
    });

    it("o tipo da conta vem das opções, mesmo que o seed diga outra coisa", () => {
        expect(buildInitialDraft({ accountId: 20, accountKind: "WALLET" }, options, "2026-12-22", INTENT_RULES).base).toMatchObject({ accountId: 20, accountKind: "CREDIT" });
    });

    it("subcategoria do seed preenche categoria e subcategoria", () => {
        expect(buildInitialDraft({ subcategoryId: 2 }, options, "2026-12-22", INTENT_RULES)).toMatchObject({ categoryId: 1, subcategoryId: 2 });
    });

    it("natureza, valor e descrição do seed", () => {
        expect(buildInitialDraft({ nature: "RECEIVE", amount: 500, description: "Teste" }, options, "2026-12-22", INTENT_RULES)).toMatchObject({ nature: "RECEIVE", base: { amount: 500, description: "Teste" } });
    });
});

const CYCLE = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;

describe("buildInitialDraft com a base no seed", () => {
    const open = (seed: object, type: string = CYCLE.type) => buildInitialDraft({ kind: { key: "PAY_CYCLE", slice: { cycle: { ...CYCLE, type } } }, ...seed }, options, "2026-12-22", INTENT_RULES);

    it("abre na base, sem a classificação que ela não usa", () => {
        expect(open({ subcategoryId: 2, description: "Teste", amount: 500 })).toMatchObject({
            kind: { key: "PAY_CYCLE", slice: { cycle: CYCLE } },
            base: { amount: 500, description: "Teste" },
            categoryId: null,
            subcategoryId: null,
            intents: {},
        });
    });

    it("deixa sem conta quando a base não aceita a do seed", () => {
        expect(open({ accountId: 20 }, "SETTLEMENT").base).toMatchObject({ accountId: undefined, accountKind: undefined });
        expect(open({ accountId: 10 }, "SETTLEMENT").base).toMatchObject({ accountId: 10, accountKind: "WALLET" });
    });
});

describe("buildInitialDraft com a intenção no seed", () => {
    const rule: IntentRule = { key: "QUALQUER", slice: z.object({}), acceptsAccount: (kind) => kind === "WALLET" };
    const open = (seed: object) => buildInitialDraft({ intents: [{ key: "QUALQUER", slice: {} }], ...seed }, options, "2026-12-22", [...INTENT_RULES, rule]);

    it("nasce ligada, e a conta que ela não aceita não entra", () => {
        expect(open({ accountId: 10 })).toMatchObject({ intents: { QUALQUER: {} }, base: { accountId: 10 } });
        expect(open({ accountId: 20 }).base?.accountId).toBeUndefined();
    });

    it("é ignorada na base que ela não complementa e quando não existe", () => {
        expect(open({ kind: { key: "PAY_CYCLE", slice: { cycle: CYCLE } } }).intents).toEqual({});
        expect(open({ intents: [{ key: "OUTRA", slice: {} }] }).intents).toEqual({});
    });
});
