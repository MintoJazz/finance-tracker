import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { planParcels } from "./plan";

const parcel = (patch: Partial<InstallmentParcelRecord> = {}): InstallmentParcelRecord => ({
    accrualEntryId: 1, transferEntryId: null, cardId: null, refDate: "2027-02-28", amount: 5000, contractAmount: 5000, isPaid: false, isConsolidated: false,
    dueDate: "2027-02-10", windowFrom: "2027-02-01", windowTo: "2027-02-28", settledAmount: 0, ...patch,
});
const live = (type: LiveEntry["type"], competenceDate: string): LiveEntry => ({ id: 9, type, competenceDate, movements: [] });
/** O contrato começa em 31/01: a parcela de fevereiro é a do dia 28. */
const kinds = (parcels: InstallmentParcelRecord[], entries: LiveEntry[] = []) => planParcels(parcels, entries, "2027-01-31").map(({ decision }) => decision.kind);

describe("planParcels", () => {
    it("em aberto e igual ao contrato: estorna, com o dia limitado ao fim do mês", () => {
        assert.deepEqual(planParcels([parcel()], [live("ACCRUAL", "2027-02-28")], "2027-01-31"), [
            { number: 1, count: 1, decision: { kind: "REVERSE", entryId: 1, posted: { amount: 5000, date: "2027-02-28" } } },
        ]);
    });

    it("paga, paga em parte ou com outro lançamento no mês: fica como está", () => {
        assert.deepEqual(kinds([parcel({ isPaid: true })]), ["HAS_PAYMENT"]);
        assert.deepEqual(kinds([parcel({ settledAmount: 1 })]), ["HAS_PAYMENT"]);
        assert.deepEqual(kinds([parcel()], [live("ADJUSTMENT", "2027-02-10")]), ["HAS_PAYMENT"]);
        assert.deepEqual(kinds([parcel()], [live("SETTLEMENT", "2027-03-10")]), ["REVERSE"]);
    });

    it("valor, data ou quantidade diferentes do contrato: não mexe, só avisa", () => {
        assert.deepEqual(kinds([parcel({ contractAmount: 4000 })]), ["DIVERGES"]);
        assert.deepEqual(kinds([parcel({ contractAmount: null })]), ["DIVERGES"]);
        assert.deepEqual(kinds([parcel({ refDate: "2027-02-27" })]), ["DIVERGES"]);
        assert.deepEqual(kinds([parcel(), parcel({ accrualEntryId: 2 })]), ["DIVERGES", "DIVERGES"]);
    });

    it("sem lançamento: já está na regra nova", () => {
        assert.deepEqual(kinds([parcel({ accrualEntryId: null })]), ["ALREADY_OPEN"]);
    });
});
