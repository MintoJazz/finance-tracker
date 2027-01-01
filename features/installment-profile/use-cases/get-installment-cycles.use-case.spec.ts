import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { CycleListItemSchema } from "@/domain/cycles/models/cycle-list-item.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { InstallmentParcel } from "@/domain/installments/core/installment-cycle-item";
import { makeGetInstallmentCycles } from "./get-installment-cycles.use-case";

const TODAY = new Date(2026, 11, 12, 12);
const session = { contextId: 7, partyId: 1 };
const card = { id: 3, name: "Cartão", icon: null, color: null };

const parcel = (dueDate: string, overrides: Partial<InstallmentParcel> = {}): InstallmentParcel => ({
    accrualEntryId: 1,
    transferEntryId: null,
    cardId: null,
    refDate: dueDate,
    amount: 1000,
    isPaid: false,
    isConsolidated: false,
    dueDate,
    windowFrom: "2026-11-01",
    windowTo: "2026-11-30",
    settledAmount: 0, contractAmount: null,
    card: null,
    ...overrides,
});

const run = async (parcels: InstallmentParcel[]) => {
    const installment = {
        totalInstallments: parcels.length,
        nextDueDate: parcels.find((p) => !p.isPaid)?.dueDate ?? null,
        endsAt: parcels.at(-1)?.dueDate ?? null,
    } as InstallmentSummary;
    const getCycles = makeGetInstallmentCycles({
        findSpaceAccess: async () => ({ canViewBalances: true }),
        findInstallmentById: async () => installment,
        listInstallmentParcels: async () => parcels,
        now: () => TODAY,
    });
    const result = await getCycles(session, { id: 1 });
    assert.ok(result.success);
    result.data.cycles.forEach((cycle) => CycleListItemSchema.parse(cycle));
    return result.data;
};

describe("getInstallmentCycles", () => {
    it("mês a mês: paga, atrasada com pagamento parcial e pendente", async () => {
        const { cycles } = await run([
            parcel("2026-10-30", { isPaid: true, settledAmount: 1000 }),
            parcel("2026-11-30", { settledAmount: 400 }),
            parcel("2026-12-30"),
        ]);

        assert.deepEqual(
            cycles.map((c) => [c.title, c.status, c.paid, c.remaining]),
            [
                ["Parcela 1 de 3", "PAID", 1000, 0],
                ["Parcela 2 de 3", "OVERDUE", 400, 600],
                ["Parcela 3 de 3", "PENDING", 0, 1000],
            ]
        );
    });

    it("em fatura: vínculo com a fatura do cartão da parcela, sem valor pago próprio", async () => {
        const { cycles } = await run([parcel("2026-12-22", { cardId: card.id, card, refDate: "2026-11-24" })]);

        assert.equal(cycles[0].status, "TRANSFERRED");
        assert.equal(cycles[0].from, "2026-11-01");
        assert.deepEqual([cycles[0].paid, cycles[0].remaining], [null, 0]);
        assert.deepEqual(cycles[0].links[0].period, { from: "2026-11-01", to: "2026-11-30" });
    });

    it("falha quando o parcelamento não existe", async () => {
        const getCycles = makeGetInstallmentCycles({
            findSpaceAccess: async () => ({ canViewBalances: true }),
            findInstallmentById: async () => null,
            listInstallmentParcels: async () => [],
        });
        const result = await getCycles(session, { id: 999 });

        assert.equal(result.success, false);
        if (!result.success) assert.equal(result.error, "Parcelamento não encontrado.");
    });
});
