import { describe, expect, it, vi } from "vitest";
import { makeGetInitialOptions } from "./get-initial-options.use-case";

const session = { partyId: 1, contextId: 5 };
const INVOICE = { from: "2026-12-29", to: "2027-01-28", amount: 700 };
const deps = (access: { canViewBalances: boolean } | null = { canViewBalances: true }) => ({
    findSpaceAccess: vi.fn(async () => access),
    listActiveWallets: vi.fn(async () => [{ id: 1, name: "B", icon: null, color: null, amount: 100, lastActivityAt: null, isArchived: false }]),
    listActiveCards: vi.fn(async () => [{ id: 2, name: "A", icon: null, color: null, limit: 0, usedLimit: 0, availableLimit: 900, closingDay: 1, dueDay: 2, lastActivityAt: null, isArchived: false }]),
    listUnitemizedInvoices: vi.fn(async () => new Map([[2, [INVOICE]]])),
    listActiveCategoryOptions: vi.fn(async () => [{ id: 3, name: "Mercado", icon: null, color: null }]),
    listActiveSubcategoryOptions: vi.fn(async () => []),
});

describe("getInitialOptions", () => {
    it("monta as contas e as opções de classificação do espaço da sessão", async () => {
        const d = deps();
        const result = await makeGetInitialOptions(d)(session);
        expect(result.success && result.data.accounts.map((a) => [a.name, a.kind, a.balance])).toEqual([["A", "CREDIT", 900], ["B", "WALLET", 100]]);
        expect(result.data?.accounts.map(({ unitemizedInvoices }) => unitemizedInvoices)).toEqual([[INVOICE], undefined]);
        expect(d.listUnitemizedInvoices).toHaveBeenCalledWith(5, [2]);
        expect(result.data?.categories).toHaveLength(1);
        expect(d.listActiveWallets).toHaveBeenCalledWith(5);
    });

    it("sem permissão, não lê nada", async () => {
        const d = deps({ canViewBalances: false });
        expect((await makeGetInitialOptions(d)(session)).success).toBe(false);
        expect(d.listActiveWallets).not.toHaveBeenCalled();
    });
});
