import { describe, expect, it, vi } from "vitest";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { makeGetCycleToPay } from "./get-cycle-to-pay.use-case";

const session = { contextId: 1, partyId: 2 };
const ref = { type: "RECURRENCE" as const, id: 40, from: "2026-12-01" };
const cycle: CycleToPay = {
    ref, to: "2026-12-31", dueDate: "2026-12-10", description: "Streaming", direction: "DEBIT",
    hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null,
};
const agreement = { id: 40, name: "Streaming", icon: null, color: null };
const get = (patch: Partial<CycleToPay> = {}, canManageBalances = true, payer: { cardId: number | null; walletId: number | null } = { cardId: 9, walletId: null }) => {
    const loadCycleToPay = vi.fn(async () => ({ cycle: { ...cycle, ...patch }, period: null, agreement, parcel: null, ...payer }));
    const run = makeGetCycleToPay({ findSpaceAccess: async () => ({ canManageBalances }), loadCycleToPay, findWallet: async (id) => (id === 13 ? null : { isArchived: id === 12 }) });
    return { loadCycleToPay, result: run(session, ref) };
};

describe("getCycleToPay", () => {
    it("sem lançamento, sugere o previsto e o cartão do acordo", async () => {
        expect(await get().result).toEqual({
            success: true,
            data: { nature: "PAY", agreement, parcel: null, dueDate: "2026-12-10", period: null, remaining: 0, suggestedAmount: 2190, needsCategory: false, cardId: 9, walletId: null },
        });
    });

    it.each([[10, 10], [12, null], [13, null]])("carteira sugerida %s: só volta se existe e está ativa (%s)", async (walletId, expected) => {
        expect(await get({}, true, { cardId: null, walletId }).result).toMatchObject({ data: { cardId: null, walletId: expected } });
    });

    it("já lançado, sugere o que falta", async () => {
        const { result } = get({ hasEntries: true, remaining: 500, direction: "CREDIT" });
        expect(await result).toMatchObject({ data: { nature: "RECEIVE", remaining: 500, suggestedAmount: 500 } });
    });

    it("ciclo que não pode ser pago volta com o motivo", async () => {
        expect(await get({ hasEntries: true }).result).toMatchObject({ success: false, error: expect.stringContaining("já foi pago") });
    });

    it("sem permissão, nem lê o ciclo", async () => {
        const { loadCycleToPay, result } = get({}, false);
        expect(await result).toMatchObject({ success: false });
        expect(loadCycleToPay).not.toHaveBeenCalled();
    });
});
