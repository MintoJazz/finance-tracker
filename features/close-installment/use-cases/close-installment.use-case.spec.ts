import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import { makeCloseInstallment } from "./close-installment.use-case";
import { makePreviewCloseInstallment } from "./preview-close-installment.use-case";

const session = { partyId: 5, contextId: 100 };
const now = () => new Date(2027, 1, 20, 12);

const parcel = (month: number, settledAmount: number, isPaid = false): InstallmentParcelRecord => {
    const date = `2027-0${month}-10`;
    return {
        accrualEntryId: settledAmount > 0 ? month : null, transferEntryId: null, cardId: null, refDate: date, amount: 1000, isPaid,
        isConsolidated: isPaid, settledAmount, dueDate: date, windowFrom: date, windowTo: date, contractAmount: 1000,
    };
};

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

/** O que grava, na ordem, com o parcelamento de quatro meses a partir de janeiro. */
function setup({ parcels = [parcel(1, 1000, true), parcel(2, 400), parcel(3, 0)], allowed = true, isArchived = false }: { parcels?: InstallmentParcelRecord[]; allowed?: boolean; isArchived?: boolean } = {}) {
    const calls: string[] = [];
    const record = (name: string) => vi.fn(async (): Promise<void> => void calls.push(name));
    const reads = {
        findByIdAndContextId: async (id: number) => ({ id, name: "Sofá", parentId: 20, isArchived }),
        listParcelsStatus: async () => parcels,
    };
    const tx = {
        ...reads,
        lockBalance: record("lock"),
        findCardById: async () => null,
        adjustValues: vi.fn(async ({ id }: { id: number }) => {
            calls.push("adjust");
            return { id };
        }),
        findContract: async () => null,
        updateEndsAt: record("endsAt"),
        addAmountEntry: record("amount"),
        archiveAccount: record("archive"),
    };
    const findSpaceAccess = async () => ({ canManageBalances: allowed });
    return {
        calls,
        close: () => makeCloseInstallment({ findSpaceAccess, runInTransaction: (work) => work(tx as unknown as Parameters<typeof work>[0]), now })(session, { id: 5 }),
        preview: () => makePreviewCloseInstallment({ findSpaceAccess, ...reads, now })(session, { id: 5 }),
    };
}

describe("closeInstallment", () => {
    it("grava o mesmo que a prévia mostra, e o encerrado continua ativo", async () => {
        const { calls, close, preview } = setup();
        const data = { keptCount: 2, partialCount: 1, cancelledCount: 1, overdueCount: 0 };
        expect(await preview()).toEqual({ success: true, data });
        expect(await close()).toEqual({ success: true, data });
        expect(calls).toEqual(["lock", "adjust"]);
    });

    it("sem nenhuma parcela que fique, arquiva por último", async () => {
        const { calls, close } = setup({ parcels: [parcel(2, 0), parcel(3, 0)] });
        expect(await close()).toMatchObject({ success: true, data: { keptCount: 0, overdueCount: 1 } });
        expect(calls.at(-1)).toBe("archive");
    });

    it.each([
        ["sem permissão", { allowed: false }],
        ["já arquivado", { isArchived: true }],
        ["sem parcela em aberto", { parcels: [parcel(1, 1000, true)] }],
    ])("recusa %s, na prévia e na gravação", async (_name, options) => {
        const { calls, close, preview } = setup(options);
        expect((await preview()).success).toBe(false);
        expect((await close()).success).toBe(false);
        expect(calls).not.toContain("adjust");
    });
});
