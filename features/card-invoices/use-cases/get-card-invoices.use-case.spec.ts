import { describe, expect, it, vi } from "vitest";
import { makeGetCardInvoices } from "./get-card-invoices.use-case";

const session = { partyId: 1, contextId: 5 };
const rule = { id: 1, agreementId: 20, dueDay: 28, dueMonth: null, closingDay: 20, closingMonth: null, effectiveFrom: new Date("2026-01-01T00:00:00Z") };
const row = {
    from: new Date("2026-02-21T00:00:00.000Z"), to: new Date("2026-03-20T00:00:00.000Z"), dueDate: new Date("2026-03-28T00:00:00.000Z"), closingDate: null,
    label: "Março 2026", status: "OPEN" as const, ruleId: 1, movementsCount: 1, isConsolidated: false, recognizedAmount: 1000, transferredAmount: 0,
    totalAmount: 1000, expectedAmount: 0, paidAmount: 300, remainingAmount: 700, settlementDate: null, hasReceipt: false, isOverdue: false,
};

function setup(overrides: Partial<Parameters<typeof makeGetCardInvoices>[0]> = {}) {
    const deps = {
        findSpaceAccess: vi.fn(async () => ({ canViewBalances: true })),
        findCycleRulesInWindow: vi.fn(async () => [rule]),
        aggregateCycles: vi.fn(async () => [row]),
        now: () => new Date(2026, 2, 5),
        ...overrides,
    };
    return { deps, run: makeGetCardInvoices(deps) };
}

describe("getCardInvoices", () => {
    it("devolve o horizonte do ano e as faturas como itens da lista de ciclos", async () => {
        const { run, deps } = setup();
        const result = await run(session, { cardId: 20, offset: 0 });
        expect(result).toMatchObject({ success: true, data: { horizon: { label: "2026", offset: 0 }, invoices: [{ title: "Março 2026", amount: 1000, from: "2026-02-21" }] } });
        expect(deps.aggregateCycles).toHaveBeenCalledWith(expect.objectContaining({ balanceId: 20, contextId: 5, balanceType: "CREDIT", includeProjected: true }));
    });

    it("o deslocamento navega entre anos", async () => {
        const { run } = setup();
        const result = await run(session, { cardId: 20, offset: 1 });
        expect(result.data?.horizon.label).toBe("2027");
    });

    it("o cartão é do espaço da sessão", async () => {
        const { run, deps } = setup();
        await run(session, { cardId: 20, offset: 0 });
        expect(deps.findCycleRulesInWindow).toHaveBeenCalledWith(expect.objectContaining({ agreementId: 20, contextId: 5 }));
    });

    it("sem regra de ciclo, recusa em português", async () => {
        const { run } = setup({ findCycleRulesInWindow: vi.fn(async () => []) });
        expect(await run(session, { cardId: 20, offset: 0 })).toEqual({ success: false, error: "Nenhuma regra de fechamento e vencimento encontrada para este cartão." });
    });

    it("sem permissão, não consulta", async () => {
        const { run, deps } = setup({ findSpaceAccess: vi.fn(async () => null) });
        expect((await run(session, { cardId: 20, offset: 0 })).success).toBe(false);
        expect(deps.findCycleRulesInWindow).not.toHaveBeenCalled();
    });
});
