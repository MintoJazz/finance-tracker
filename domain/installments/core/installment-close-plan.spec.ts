import { describe, expect, it } from "vitest";
import type { InstallmentParcelRecord } from "../models/installment-records";
import { planInstallmentClose } from "./installment-close-plan";

const parcel = (month: number, over: Partial<InstallmentParcelRecord> = {}): InstallmentParcelRecord => {
    const date = `2027-0${month}-10`;
    return {
        accrualEntryId: null, transferEntryId: null, cardId: null, refDate: date, amount: 25000, isPaid: false, isConsolidated: false,
        settledAmount: 0, dueDate: date, windowFrom: date, windowTo: date, contractAmount: 25000, ...over,
    };
};
const paid = { isPaid: true, isConsolidated: true, settledAmount: 25000, accrualEntryId: 1 };
const plan = (parcels: InstallmentParcelRecord[]) => planInstallmentClose({ parcels, name: "Sofá", today: "2027-03-20" });

describe("planInstallmentClose", () => {
    it("mantém a paga e cancela as outras, contando as atrasadas", () => {
        const result = plan([parcel(1, paid), parcel(2), parcel(3), parcel(4)]);
        expect(result.preview).toEqual({ keptCount: 1, partialCount: 0, cancelledCount: 3, overdueCount: 2 });
        expect(result.newEndsAt).toBe("2027-01-10");
        expect(result.updates).toEqual([]);
        expect(result.cancellations).toHaveLength(3);
    });

    it("a paga em parte fica com o valor já pago e com o número novo", () => {
        const result = plan([parcel(1, paid), parcel(2, { accrualEntryId: 7, settledAmount: 10000 }), parcel(3)]);
        expect(result.preview).toEqual({ keptCount: 2, partialCount: 1, cancelledCount: 1, overdueCount: 1 });
        expect(result.updates).toEqual([{ accrualEntryId: 7, transferEntryId: null, newAmount: 10000, description: "Sofá (2/2)" }]);
        expect(result.newEndsAt).toBe("2027-02-10");
        expect(result.contractTail).toContainEqual({ date: "2027-02-10", amount: 10000 });
    });

    it("o mês cancelado entre duas pagas vale zero no contrato", () => {
        const { contractTail, newEndsAt } = plan([parcel(1, paid), parcel(2), parcel(3, paid), parcel(4)]);
        expect(newEndsAt).toBe("2027-03-10");
        expect(contractTail.find(({ date }) => date === "2027-02-10")?.amount).toBe(0);
        expect(contractTail.find(({ date }) => date === "2027-03-10")?.amount).toBe(25000);
    });

    it("sem nada pago, nenhuma fica e o contrato passa a valer zero", () => {
        const result = plan([parcel(4), parcel(5)]);
        expect(result.preview).toEqual({ keptCount: 0, partialCount: 0, cancelledCount: 2, overdueCount: 0 });
        expect(result.newEndsAt).toBeNull();
        expect(result.contractTail).toEqual([{ date: "2027-04-10", amount: 0 }]);
    });

    it("no cartão, a de fatura fechada fica mesmo sem pagamento, e só os cartões das canceladas recebem estorno", () => {
        const card = (cardId: number, entry: number) => ({ cardId, accrualEntryId: entry, transferEntryId: entry + 1 });
        const result = plan([parcel(2, { ...card(8, 10), isConsolidated: true }), parcel(3, card(9, 20)), parcel(4, card(9, 30))]);
        expect(result.preview).toMatchObject({ keptCount: 1, cancelledCount: 2 });
        expect(result.cardIds).toEqual([9]);
        expect(result.contractTail).toEqual([]);
    });

    it("recusa quando não há parcela em aberto", () => {
        expect(() => plan([parcel(1, paid)])).toThrow();
    });
});
