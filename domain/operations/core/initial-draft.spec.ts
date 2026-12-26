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
        const draft = buildInitialDraft({}, options, "2026-12-22");
        expect(draft).toMatchObject({ nature: "PAY", base: { dueDate: "2026-12-22", description: "" }, intents: {} });
        expect(draft.base?.accountId).toBeUndefined();
    });

    it("o vencimento padrão é o dia recebido (local), não um instante UTC", () => {
        expect(buildInitialDraft({}, options, "2026-12-22").base?.dueDate).toBe("2026-12-22");
    });

    it("o tipo da conta vem das opções, mesmo que o seed diga outra coisa", () => {
        expect(buildInitialDraft({ accountId: 20, accountKind: "WALLET" }, options, "2026-12-22").base).toMatchObject({ accountId: 20, accountKind: "CREDIT" });
    });

    it("subcategoria do seed preenche categoria e subcategoria", () => {
        expect(buildInitialDraft({ subcategoryId: 2 }, options, "2026-12-22")).toMatchObject({ categoryId: 1, subcategoryId: 2 });
    });

    it("natureza, valor e descrição do seed", () => {
        expect(buildInitialDraft({ nature: "RECEIVE", amount: 500, description: "Teste" }, options, "2026-12-22")).toMatchObject({ nature: "RECEIVE", base: { amount: 500, description: "Teste" } });
    });
});
