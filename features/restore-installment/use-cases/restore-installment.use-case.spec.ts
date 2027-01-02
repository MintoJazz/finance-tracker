import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { makeRestoreInstallment } from "./restore-installment.use-case";

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
});

function setup(found: Partial<InstallmentSummary> | null, allowed = true) {
    const restoreAccount = vi.fn(async () => {});
    const restore = makeRestoreInstallment({
        findSpaceAccess: async () => ({ canManageBalances: allowed }),
        findInstallmentById: async () => found as InstallmentSummary | null,
        restoreAccount,
    });
    return { restoreAccount, run: () => restore({ partyId: 5, contextId: 100 }, { id: 42 }) };
}

describe("restoreInstallment", () => {
    it("traz de volta o arquivado", async () => {
        const { restoreAccount, run } = setup({ isArchived: true, totalInstallments: 3 });
        expect((await run()).success).toBe(true);
        expect(restoreAccount).toHaveBeenCalledWith(42, 100);
    });

    it.each<[string, Partial<InstallmentSummary> | null, boolean]>([
        ["o que não existe", null, true],
        ["o que não está arquivado", { isArchived: false, totalInstallments: 3 }, true],
        ["o encerrado sem nenhuma parcela", { isArchived: true, totalInstallments: 0 }, true],
        ["sem permissão", { isArchived: true, totalInstallments: 3 }, false],
    ])("recusa %s", async (_name, found, allowed) => {
        const { restoreAccount, run } = setup(found, allowed);
        expect((await run()).success).toBe(false);
        expect(restoreAccount).not.toHaveBeenCalled();
    });
});
