import { describe, expect, it, vi } from "vitest";
import { makeGetCardCycleDetail } from "./get-card-cycle-detail.use-case";

const session = { partyId: 1, contextId: 10 };
const day = new Date("2026-01-01");

function setup({ canViewBalances = true, found = true } = {}) {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const reads: unknown[] = [];
    const getDetail = makeGetCardCycleDetail({
        findSpaceAccess: async () => ({ canViewBalances }),
        findAgreementContext: async (...args) => {
            reads.push(args);
            return found
                ? { balanceId: 62, balanceName: "Cartão", balanceType: "CREDIT", isActive: true, frequency: "MONTHLY", interval: 1, startsAt: day, endsAt: null }
                : null;
        },
        findCycleRulesInWindow: async () => [
            { id: 1, agreementId: 62, dueDay: 5, dueMonth: null, closingDay: 28, closingMonth: null, effectiveFrom: day },
        ],
        aggregateCycles: async ({ windows }) =>
            windows.map(({ label, dueDate }) => ({
                from: day, to: day, dueDate, label, ruleId: 1, closingDate: null, settlementDate: null,
                movementsCount: 0, isConsolidated: false, recognizedAmount: 0, paidAmount: 0, transferredAmount: 0,
                remainingAmount: 0, totalAmount: 0, expectedAmount: 0, hasReceipt: false, isOverdue: false, status: "OPEN",
            })),
        listLiveEntries: async () => [],
        now: () => new Date(2026, 11, 12),
    });
    return { reads, run: (range?: { from: string; to: string }) => getDetail(session, { cardId: 62, range }) };
}

describe("getCardCycleDetail", () => {
    it("sem período pedido abre o ciclo de hoje, com a vizinhança", async () => {
        const result = await setup().run();
        expect(result.success).toBe(true);
        if (!result.success) return;
        expect(result.data.from <= "2026-12-12" && "2026-12-12" <= result.data.to).toBe(true);
        expect(result.data.prev).not.toBeNull();
        expect(result.data.next).not.toBeNull();
    });

    it("período que não é um ciclo é recusado com a mensagem da regra", async () => {
        expect((await setup().run({ from: "2026-03-02", to: "2026-03-09" })).success).toBe(false);
    });

    it("sem permissão não lê", async () => {
        const { run, reads } = setup({ canViewBalances: false });
        expect((await run()).success).toBe(false);
        expect(reads).toEqual([]);
    });

    it("cartão fora do contexto", async () => {
        expect(await setup({ found: false }).run()).toEqual({ success: false, error: "Cartão não encontrado." });
    });
});
