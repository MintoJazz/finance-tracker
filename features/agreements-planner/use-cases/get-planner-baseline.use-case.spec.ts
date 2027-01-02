import { describe, expect, it, vi } from "vitest";
import type { AgreementAccount, SettlementLink } from "@/domain/agreements/models/agreement-account.schema";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { makeGetPlannerBaseline } from "./get-planner-baseline.use-case";
import { option, plannerCycle } from "./planner-fixtures";

const session = { partyId: 5, contextId: 1 };
const BRUNO = 2;
const now = () => new Date(2026, 11, 29);

const wallet = (id: number, amount: number): WalletSummary => ({ ...option(id, "Conta"), amount, lastActivityAt: null, isArchived: false });
const card = (id: number, limit: number): CardSummary => ({
    ...option(id, "Cartão"), limit, usedLimit: 0, availableLimit: limit, closingDay: 1, dueDay: 10, lastActivityAt: null, isArchived: false,
});
const account = (id: number, type: AgreementAccount["type"]): AgreementAccount => ({
    ...option(id, `Conta ${id}`), type, isEnabled: true, isArchived: false, createdAt: "2026-01-01", category: null,
    contract: { frequency: "ONCE", interval: 1, startsAt: "2026-01-01", endsAt: null, rules: [] },
});
const link = (balanceId: number): SettlementLink => ({
    balanceId, direction: "OUT", mode: "MANUAL", other: { balanceId: balanceId + 100, contextId: BRUNO, type: "RECEIVABLE" },
});

function setup(canViewBalances = true) {
    const balances: Record<number, number> = { 10: -10_000, 11: 4_000, 20: -900 };
    const loadPlannerCycles = vi.fn(async () => [plannerCycle(12, 100)]);
    const sumByBalance = vi.fn(async (ids: number[]) => new Map(ids.map((id) => [id, balances[id] ?? 0])));
    const get = makeGetPlannerBaseline({
        findSpaceAccess: async () => ({ canViewBalances }),
        loadPlannerCycles,
        listAgreementAccounts: async () => [account(10, "PAYABLE"), account(11, "RECEIVABLE"), account(12, "PAYABLE"), account(20, "CREDIT")],
        listSettlementLinks: async () => [link(10), link(11)],
        listActiveWallets: async () => [wallet(1, 1500), wallet(2, -500)],
        listActiveCards: async () => [card(20, 1000)],
        sumByBalance,
        now,
    });
    return { get, loadPlannerCycles, sumByBalance };
}

describe("makeGetPlannerBaseline", () => {
    it("traz as carteiras, os cartões, as contas com outras pessoas e os ciclos pedidos", async () => {
        const { get, loadPlannerCycles, sumByBalance } = setup();
        const refs = [{ type: "ONE_TIME" as const, id: 12, from: "2026-12-01" }];
        expect(await get(session, { cycles: refs })).toEqual({
            success: true,
            data: {
                cycles: [plannerCycle(12, 100)],
                baseline: {
                    wallets: 1000,
                    accounts: [{ id: 10, balance: -10_000, limit: null }, { id: 11, balance: 4_000, limit: null }, { id: 20, balance: -900, limit: 1000 }],
                    openWithPeople: [{ partyId: BRUNO, type: "PAYABLE", open: 10_000 }, { partyId: BRUNO, type: "RECEIVABLE", open: 4_000 }],
                },
            },
        });
        expect(loadPlannerCycles).toHaveBeenCalledWith(1, { refs }, now());
        // Uma soma só, e sem a conta que é do próprio espaço.
        expect(sumByBalance.mock.calls).toEqual([[[10, 11, 20]]]);
    });

    it("sem permissão, nega e não busca", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const { get, loadPlannerCycles } = setup(false);
        expect((await get(session, { cycles: [] })).success).toBe(false);
        expect(loadPlannerCycles).not.toHaveBeenCalled();
    });
});
