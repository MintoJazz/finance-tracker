import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import { makeDiscardInstallment } from "./discard-installment.use-case";

const session = { partyId: 5, contextId: 100 };

const parcel = (overrides: Partial<InstallmentParcelRecord> = {}): InstallmentParcelRecord => ({
    accrualEntryId: 1, transferEntryId: 2, cardId: 7, refDate: "2026-12-15", amount: 1000, isPaid: false, isConsolidated: true,
    settledAmount: 0, dueDate: "2027-01-09", windowFrom: "2026-12-02", windowTo: "2027-01-01", contractAmount: null, ...overrides,
});

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

type Options = { parcels?: InstallmentParcelRecord[]; allowed?: boolean; isArchived?: boolean; isCardArchived?: boolean; hasPayment?: boolean };

function setup({ parcels = [parcel()], allowed = true, isArchived = false, isCardArchived = false, hasPayment = false }: Options = {}) {
    const calls: string[] = [];
    const tx = {
        lockBalance: async (_contextId: number, id: number) => void calls.push(`lock-${id}`),
        findByIdAndContextId: async (id: number) => ({ id, name: "Sofá", parentId: 20, isArchived }),
        listParcelsStatus: async () => parcels,
        findCardById: async (_contextId: number, id: number) => ({ id, balanceType: "CREDIT", isArchived: isCardArchived }),
        hasInvoicePayment: async () => hasPayment,
        adjustValues: vi.fn(async ({ id }: { id: number }) => {
            calls.push("reverse");
            return { id, updatedCount: 0, addedCount: 0, cancelledCount: parcels.length };
        }),
        findContract: async () => null,
        addAmountEntry: async () => undefined,
        archiveAccount: async () => void calls.push("archive"),
    };
    const run = makeDiscardInstallment({
        findSpaceAccess: async () => ({ canManageBalances: allowed }),
        runInTransaction: (work) => work(tx as unknown as Parameters<typeof work>[0]),
    });
    return { calls, tx, discard: () => run(session, { id: 5 }) };
}

describe("discardInstallment", () => {
    it("estorna todas as parcelas, também a de fatura fechada, e tira da lista por último", async () => {
        const { calls, tx, discard } = setup({ parcels: [parcel(), parcel({ accrualEntryId: 3, transferEntryId: 4, isConsolidated: false })] });
        expect(await discard()).toMatchObject({ success: true });
        expect(tx.adjustValues).toHaveBeenCalledWith(expect.objectContaining({ cancellations: [{ accrualEntryId: 1, transferEntryId: 2 }, { accrualEntryId: 3, transferEntryId: 4 }] }));
        expect(calls).toEqual(["lock-5", "lock-7", "reverse", "archive"]);
    });

    it.each<[string, Options]>([
        ["sem permissão", { allowed: false }],
        ["já arquivado", { isArchived: true }],
        ["cartão arquivado", { isCardArchived: true }],
        ["fatura com pagamento", { hasPayment: true }],
        ["parcela paga", { parcels: [parcel({ isPaid: true })] }],
        ["mês a mês", { parcels: [parcel({ cardId: null, transferEntryId: null })] }],
        ["sem nenhuma parcela", { parcels: [] }],
    ])("recusa %s, sem gravar nada", async (_name, options) => {
        const { calls, discard } = setup(options);
        expect(await discard()).toMatchObject({ success: false });
        expect(calls).not.toContain("reverse");
        expect(calls).not.toContain("archive");
    });
});
