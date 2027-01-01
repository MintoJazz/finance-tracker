import { describe, expect, it } from "vitest";
import { chooseCardInvoiceRule, ChooseCardInvoiceSliceSchema } from "./choose-card-invoice";
import type { DraftShape, PlanContext } from "./intent.types";

const draft = (accountKind: "WALLET" | "CREDIT"): DraftShape => ({
    nature: "PAY",
    base: { accountId: 1, accountKind, amount: 100, dueDate: "2026-03-05", description: "x" },
    intents: {},
});
const slice = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março 2026" };

describe("chooseCardInvoiceRule", () => {
    it("a fatia exige datas civis e nome", () => {
        expect(ChooseCardInvoiceSliceSchema.safeParse(slice).success).toBe(true);
        expect(ChooseCardInvoiceSliceSchema.safeParse({ ...slice, from: "" }).success).toBe(false);
        expect(ChooseCardInvoiceSliceSchema.safeParse({ ...slice, label: "" }).success).toBe(false);
    });

    it("a fatia inicial é vazia (ainda não escolhida)", () => {
        expect(chooseCardInvoiceRule.initialSlice?.({})).toEqual({ from: "", to: "", dueDate: "", label: "" });
    });

    it("só vale em conta de cartão", () => {
        expect(chooseCardInvoiceRule.validate?.(draft("CREDIT"), slice)).toEqual([]);
        expect(chooseCardInvoiceRule.validate?.(draft("WALLET"), slice)).toEqual([{ path: ["intents", "CHOOSE_CARD_INVOICE"], message: "A fatura só pode ser escolhida em compras no cartão." }]);
    });

    it("o plano muda o lançamento: competência pelo ciclo do cartão que contém o início", () => {
        const calls: [string, Record<string, unknown>][] = [];
        chooseCardInvoiceRule.plan?.({ draft: draft("CREDIT"), updateInput: (id: string, patch: Record<string, unknown>) => calls.push([id, patch]) } as unknown as PlanContext, slice);
        expect(calls).toEqual([["base.entry", { competenceDate: "2026-02-21", competenceCycleOfAccount: true }]]);
    });
});
