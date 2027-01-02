import { describe, expect, it } from "vitest";
import { buildInvoiceAdjustment } from "./build-invoice-adjustment";

const build = (amount: number) => buildInvoiceAdjustment({ cardId: 7, amount, day: "2026-12-10" });

describe("buildInvoiceAdjustment", () => {
    it("aumentar a dívida é um movimento negativo só no cartão", () => {
        expect(build(700)).toMatchObject({ type: "ADJUSTMENT", dueDate: "2026-12-10", competenceDate: "2026-12-10", movements: [{ balanceId: 7, amount: -700, direction: "DEBIT" }] });
    });

    it("diminuir a dívida é um movimento positivo", () => {
        expect(build(-50).movements).toEqual([{ balanceId: 7, amount: 50, direction: "CREDIT" }]);
    });

    it("recusa valor zero, reservado à dispensa", () => {
        expect(() => build(0)).toThrow();
    });
});
