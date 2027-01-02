import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { InstallmentParcelStatusRecord } from "../models/installment-records";
import { InstallmentDomainError } from "./installment-errors";
import { planInstallmentValuesApplication } from "./installment-values-apply";

const parcel = (n: number, over: Partial<InstallmentParcelStatusRecord> = {}): InstallmentParcelStatusRecord => ({
    accrualEntryId: n * 10,
    transferEntryId: n * 10 + 1,
    cardId: 99,
    refDate: `2026-0${n}-15`,
    amount: 10000,
    isPaid: false,
    isConsolidated: false,
    settledAmount: 0,
    ...over,
});

// 1 consolidada + 3 abertas, no cartão 99
const parcels = [parcel(1, { isConsolidated: true, isPaid: true }), parcel(2), parcel(3), parcel(4)];
const base = { parcels, name: "Notebook", subcategoryId: 20 };

describe("planInstallmentValuesApplication", () => {
    it("redistribui o total com a dízima na última aberta e numera k/N", () => {
        const app = planInstallmentValuesApplication({ ...base, newTotalInstallments: 4, editMode: "TOTAL_AMOUNT", targetAmount: 20000 });

        assert.deepEqual(
            app.updates.map((u) => [u.accrualEntryId, u.newAmount, u.description]),
            [
                [20, 3333, "Notebook (2/4)"],
                [30, 3333, "Notebook (3/4)"],
                [40, 3334, "Notebook (4/4)"],
            ],
        );
        assert.deepEqual(app.cancellations, []);
        assert.deepEqual(app.additions, []);
        assert.equal(app.newEndsAt, "2026-04-15");
        assert.equal(app.activeCardId, 99);
        assert.equal(app.willWriteCardTransfers, true);
        assert.deepEqual(app.openTail, [
            { date: "2026-02-15", amount: 3333 },
            { date: "2026-03-15", amount: 3333 },
            { date: "2026-04-15", amount: 3334 },
        ]);
    });

    it("reduz cancelando as últimas abertas e não regrava as de valor igual", () => {
        const app = planInstallmentValuesApplication({ ...base, newTotalInstallments: 3, editMode: "INSTALLMENT_AMOUNT", targetAmount: 10000 });

        assert.deepEqual(app.updates, []);
        assert.deepEqual(app.cancellations, [{ accrualEntryId: 40, transferEntryId: 41 }]);
        assert.equal(app.newEndsAt, "2026-03-15");
        assert.equal(app.willWriteCardTransfers, false);
    });

    it("reduz até só restar a consolidada", () => {
        const app = planInstallmentValuesApplication({ ...base, newTotalInstallments: 1, editMode: "INSTALLMENT_AMOUNT", targetAmount: 10000 });

        assert.equal(app.cancellations.length, 3);
        assert.deepEqual(app.openTail, []);
        assert.equal(app.newEndsAt, "2026-01-15");
    });

    it("acrescenta parcelas mensais depois da última e numera em ordem cronológica", () => {
        const app = planInstallmentValuesApplication({ ...base, newTotalInstallments: 6, editMode: "INSTALLMENT_AMOUNT", targetAmount: 12000 });

        assert.deepEqual(app.additions, [
            { date: "2026-05-15", amount: 12000, description: "Notebook (5/6)" },
            { date: "2026-06-15", amount: 12000, description: "Notebook (6/6)" },
        ]);
        assert.equal(app.updates.length, 3);
        assert.equal(app.newEndsAt, "2026-06-15");
        assert.equal(app.openTail.length, 5);
    });

    it("mês a mês não tem cartão nem TRANSFER", () => {
        const monthly = [parcel(1, { transferEntryId: null, cardId: null }), parcel(2, { transferEntryId: null, cardId: null })];
        const app = planInstallmentValuesApplication({ ...base, parcels: monthly, newTotalInstallments: 3, editMode: "INSTALLMENT_AMOUNT", targetAmount: 6000 });

        assert.equal(app.isInvoice, false);
        assert.equal(app.activeCardId, null);
        assert.equal(app.willWriteCardTransfers, false);
        assert.equal(app.additions.length, 1);
    });

    it("mês a mês, o contrato ganha um valor por mês: a paga guarda o dela, e o mês cancelado fica zerado", () => {
        const open = { transferEntryId: null, cardId: null, accrualEntryId: null };
        const monthly = [parcel(1, open), parcel(2, open), parcel(3, { ...open, accrualEntryId: 30, isPaid: true, isConsolidated: true })];
        const app = planInstallmentValuesApplication({ ...base, subcategoryId: null, parcels: monthly, newTotalInstallments: 2, editMode: "INSTALLMENT_AMOUNT", targetAmount: 6000 });

        assert.deepEqual(app.openTail, [{ date: "2026-01-15", amount: 6000 }, { date: "2026-02-15", amount: 0 }, { date: "2026-03-15", amount: 10000 }]);
        assert.deepEqual(app.cancellations, [{ accrualEntryId: null, transferEntryId: null }]);
    });

    it("usa o cartão da última parcela quando nenhuma aberta tem cartão", () => {
        const app = planInstallmentValuesApplication({
            ...base,
            parcels: [parcel(1, { isConsolidated: true, cardId: 7 }), parcel(2, { cardId: null })],
            newTotalInstallments: 2,
            editMode: "INSTALLMENT_AMOUNT",
            targetAmount: 5000,
        });
        assert.equal(app.activeCardId, 7);
    });

    it("recusa acrescentar sem subcategoria", () => {
        assert.throws(
            () => planInstallmentValuesApplication({ ...base, subcategoryId: null, newTotalInstallments: 5, editMode: "INSTALLMENT_AMOUNT", targetAmount: 10000 }),
            (e) => e instanceof InstallmentDomainError && e.code === "SUBCATEGORY_NOT_FOUND",
        );
    });

    it("recusa quando todas as parcelas já estão consolidadas", () => {
        assert.throws(
            () => planInstallmentValuesApplication({ ...base, parcels: [parcels[0]], newTotalInstallments: 2, editMode: "INSTALLMENT_AMOUNT", targetAmount: 10000 }),
            InstallmentDomainError,
        );
    });

    it("recusa cancelar parcela paga em parte ou deixá-la valendo menos que o já pago", () => {
        const withPartial = (n: number) => parcels.map((item) => (item.refDate === `2026-0${n}-15` ? { ...item, settledAmount: 4000 } : item));
        const plan = (n: number, newTotalInstallments: number, targetAmount: number) => () =>
            planInstallmentValuesApplication({ ...base, parcels: withPartial(n), newTotalInstallments, editMode: "INSTALLMENT_AMOUNT", targetAmount });

        assert.throws(plan(4, 3, 10000), (error: InstallmentDomainError) => error.code === "PARCEL_PARTIALLY_PAID" && /15\/04\/2026/.test(error.message));
        assert.throws(plan(2, 4, 3999), (error: InstallmentDomainError) => error.code === "PARCEL_PARTIALLY_PAID");
        assert.doesNotThrow(plan(2, 3, 4000));
    });
});
