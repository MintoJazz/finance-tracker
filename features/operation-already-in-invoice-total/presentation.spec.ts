import { describe, expect, it } from "vitest";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { alreadyInInvoiceTotalExtension } from "./presentation";

const options = {
    accounts: [{ id: 7, name: "Nubank", icon: null, color: null, kind: "CREDIT" as const, subtitle: "", balance: 0, unitemizedInvoices: [{ from: "2026-12-29", to: "2027-01-28", amount: 700 }] }],
    categories: [],
    subcategories: [],
};
const draft = (base: object = {}, intents: PartialOperationDraft["intents"] = {}) =>
    ({ nature: "PAY", categoryId: null, subcategoryId: null, newCategory: null, newSubcategory: null, base: { accountId: 7, accountKind: "CREDIT", amount: 300, dueDate: "2027-01-02", ...base }, intents }) as PartialOperationDraft;
const isOffered = (...args: Parameters<typeof draft>) => alreadyInInvoiceTotalExtension.offerFor?.(draft(...args), options);
const invoice = { from: "2026-12-29", to: "2027-01-28", dueDate: "2027-02-05", label: "Fevereiro 2027" };

describe("alreadyInInvoiceTotalExtension", () => {
    it("aparece quando a fatura da data ou a escolhida tem valor a detalhar e a compra cabe", () => {
        expect(isOffered()).toBe(true);
        expect(isOffered({ amount: undefined })).toBe(true);
        expect(isOffered({ dueDate: "2027-02-10" })).toBe(false);
        expect(isOffered({ dueDate: "2027-02-10" }, { CHOOSE_CARD_INVOICE: invoice })).toBe(true);
        expect(isOffered({ amount: 701 })).toBe(false);
        expect(isOffered({ accountId: 8 })).toBe(false);
    });

    it("ligada, não some quando o valor passa do que há", () => {
        expect(isOffered({ amount: 701 }, { ALREADY_IN_INVOICE_TOTAL: {} })).toBe(true);
    });

    it("a revisão diz o que sobra", () => {
        const left = (amount: number) => alreadyInInvoiceTotalExtension.summary?.(draft({ amount }, { ALREADY_IN_INVOICE_TOTAL: {} }), options)?.rows[1].value;
        expect(left(300)).toEqual({ kind: "money", cents: 400 });
        expect(left(701)).toEqual({ kind: "text", text: "A compra não cabe" });
    });
});
