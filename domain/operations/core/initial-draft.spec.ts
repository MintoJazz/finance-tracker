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

/** Intenção fictícia que grava no lugar do lançamento comum e só aceita carteira. */
const replacing = {
    key: "REPLACES_ENTRY",
    slice: z.object({ target: z.number() }),
    seed: z.object({ target: z.number() }),
    replaces: ["entry", "classification", "description"],
    acceptsAccount: (kind) => kind === "WALLET",
} satisfies IntentRule<string, { target: number }>;

describe("buildInitialDraft com intenção no seed", () => {
    const open = (seed: object) => buildInitialDraft({ intent: { key: "REPLACES_ENTRY", slice: { target: 7 } }, ...seed }, options, "2026-12-22", [...INTENT_RULES, replacing]);

    it("abre com a intenção ligada e sem a classificação que ela substitui", () => {
        expect(open({ subcategoryId: 2, description: "Teste", amount: 500 })).toMatchObject({
            base: { amount: 500, description: "Teste" },
            categoryId: null,
            subcategoryId: null,
            intents: { REPLACES_ENTRY: { target: 7 } },
        });
    });

    it("deixa sem conta quando a intenção não aceita a do seed", () => {
        expect(open({ accountId: 20 }).base).toMatchObject({ accountId: undefined, accountKind: undefined });
        expect(open({ accountId: 10 }).base).toMatchObject({ accountId: 10, accountKind: "WALLET" });
    });
});
