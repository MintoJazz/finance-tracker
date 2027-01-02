import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeArchiveInstallment } from "./archive-installment.use-case";

const session = { partyId: 5, contextId: 100 };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ allowed = true, isArchived = false, paid = [true, true] }: { allowed?: boolean; isArchived?: boolean; paid?: boolean[] } = {}) {
    const archiveAccount = vi.fn(async () => {});
    const archive = makeArchiveInstallment({
        findSpaceAccess: async () => ({ canManageBalances: allowed }),
        runInTransaction: (work) =>
            work({
                lockBalance: async () => {},
                findByIdAndContextId: async (id) => ({ id, name: "Sofá", parentId: null, isArchived }),
                listParcelsStatus: async () =>
                    paid.map((isPaid) => ({ accrualEntryId: 1, transferEntryId: null, cardId: null, refDate: "2026-01-10", amount: 1000, isPaid, isConsolidated: isPaid, settledAmount: 0 })),
                archiveAccount,
            }),
    });
    return { archiveAccount, run: () => archive(session, { id: 42 }) };
}

describe("archiveInstallment", () => {
    it("arquiva o quitado", async () => {
        const { archiveAccount, run } = setup();
        expect((await run()).success).toBe(true);
        expect(archiveAccount).toHaveBeenCalledWith(42, 100);
    });

    it.each([
        ["com parcela em aberto", { paid: [true, false] }],
        ["sem nenhuma parcela", { paid: [] }],
        ["já arquivado", { isArchived: true }],
        ["sem permissão", { allowed: false }],
    ])("recusa %s", async (_name, options) => {
        const { archiveAccount, run } = setup(options);
        expect((await run()).success).toBe(false);
        expect(archiveAccount).not.toHaveBeenCalled();
    });
});
