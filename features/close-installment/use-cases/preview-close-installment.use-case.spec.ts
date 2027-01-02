import { expect, it, vi } from "vitest";
import { makePreviewCloseInstallment } from "./preview-close-installment.use-case";

it("parcelamento de outro espaço não é encontrado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const findByIdAndContextId = vi.fn(async () => null);
    const listParcelsStatus = vi.fn(async () => []);
    const preview = makePreviewCloseInstallment({ findSpaceAccess: async () => ({ canManageBalances: true }), findByIdAndContextId, listParcelsStatus });

    expect(await preview({ partyId: 5, contextId: 100 }, { id: 7 })).toMatchObject({ success: false, error: "Parcelamento não encontrado." });
    expect(findByIdAndContextId).toHaveBeenCalledWith(7, 100);
    expect(listParcelsStatus).not.toHaveBeenCalled();
});
