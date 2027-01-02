import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { breakDownInvoice, invoiceAdjustmentDay, invoiceAmountBlocker, planInvoiceAmount, planInvoiceAmountRemoval } from "./plan-invoice-amount";

const CARD = 7;
let nextId = 1;
/** `debt`: quanto o lançamento aumenta a dívida do cartão. */
const entry = (type: LiveEntry["type"], debt: number): LiveEntry => ({
    id: nextId++,
    type,
    competenceDate: "2026-12-10",
    movements: type === "ADJUSTMENT" ? [{ balanceId: CARD, amount: -debt }] : [{ balanceId: CARD, amount: -debt }, { balanceId: 99, amount: debt }],
});
const invoice = (...entries: LiveEntry[]) => breakDownInvoice(CARD, entries);

describe("breakDownInvoice", () => {
    it("separa compras e parcelas, pagamento e ajuste", () => {
        const adjustment = entry("ADJUSTMENT", 70_000);
        expect(invoice(entry("DIRECT", 10_000), entry("TRANSFER", 20_000), adjustment, entry("SETTLEMENT", -5_000))).toEqual({
            launched: 30_000, settled: 5_000, unitemized: 70_000, adjustmentIds: [adjustment.id],
        });
    });

    it("compra devolvida diminui o lançado, e não conta como pagamento", () => {
        expect(invoice(entry("DIRECT", 10_000), entry("DIRECT", -4_000))).toMatchObject({ launched: 6_000, settled: 0 });
    });
});

describe("planInvoiceAmount", () => {
    it("grava só a diferença para o que já foi lançado", () => {
        expect(planInvoiceAmount(invoice(entry("TRANSFER", 30_000)), 100_000)).toEqual({ reversals: [], adjustment: 70_000 });
    });

    it("definir de novo estorna o ajuste antigo e parte dos lançamentos", () => {
        const old = entry("ADJUSTMENT", 70_000);
        expect(planInvoiceAmount(invoice(entry("DIRECT", 50_000), old), 100_000)).toEqual({ reversals: [old.id], adjustment: 50_000 });
    });

    it("total menor que o lançado vira ajuste negativo", () => {
        expect(planInvoiceAmount(invoice(entry("DIRECT", 30_000)), 25_000)).toEqual({ reversals: [], adjustment: -5_000 });
    });

    it("total igual ao lançado só tira o ajuste, e o mesmo total não grava nada", () => {
        const old = entry("ADJUSTMENT", 70_000);
        const current = invoice(entry("DIRECT", 30_000), old);
        expect(planInvoiceAmount(current, 30_000)).toEqual({ reversals: [old.id], adjustment: 0 });
        expect(planInvoiceAmount(current, 100_000)).toEqual({ reversals: [], adjustment: 0 });
    });

    it("recusa valor menor que o já pago e aceita o igual", () => {
        const paid = invoice(entry("DIRECT", 30_000), entry("SETTLEMENT", -20_000));
        expect(() => planInvoiceAmount(paid, 19_999)).toThrow(/Já foram pagos/);
        expect(planInvoiceAmount(paid, 20_000).adjustment).toBe(-10_000);
    });
});

describe("planInvoiceAmountRemoval", () => {
    it("estorna o ajuste", () => {
        const old = entry("ADJUSTMENT", 70_000);
        expect(planInvoiceAmountRemoval(invoice(old))).toEqual({ reversals: [old.id], adjustment: 0 });
    });

    it("recusa sem valor definido e quando o pagamento passa dos lançamentos", () => {
        expect(() => planInvoiceAmountRemoval(invoice(entry("DIRECT", 100)))).toThrow(/não tem um valor definido/);
        expect(() => planInvoiceAmountRemoval(invoice(entry("ADJUSTMENT", 100), entry("SETTLEMENT", -100)))).toThrow(/Desfaça primeiro/);
    });
});

describe("quando e em que dia", () => {
    it("aceita a fatura atual e as passadas, não a futura nem outro ciclo", () => {
        const of = (type: "CARD_INVOICE" | "RECURRENCE", from: string) => invoiceAmountBlocker({ type, from }, "2026-12-15");
        expect([of("CARD_INVOICE", "2026-12-15"), of("CARD_INVOICE", "2025-01-01")]).toEqual([null, null]);
        expect(of("CARD_INVOICE", "2026-12-16")).toMatch(/ainda não começou/);
        expect(of("RECURRENCE", "2026-12-01")).toMatch(/Só a fatura/);
    });

    it("o ajuste fica dentro da fatura", () => {
        expect(invoiceAdjustmentDay("2026-12-20", "2026-12-15")).toBe("2026-12-15");
        expect(invoiceAdjustmentDay("2026-11-20", "2026-12-15")).toBe("2026-11-20");
    });
});
