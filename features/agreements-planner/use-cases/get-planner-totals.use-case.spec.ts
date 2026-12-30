import { describe, expect, it, vi } from "vitest";
import { makeGetPlannerTotals } from "./get-planner-totals.use-case";
import { plannerCycle } from "./planner-fixtures";

const session = { partyId: 5, contextId: 100 };

describe("makeGetPlannerTotals", () => {
    it("soma o restante e o pago, com o não registrado à parte", async () => {
        const totals = makeGetPlannerTotals({
            findSpaceAccess: async () => ({ canViewBalances: true }),
            loadPlannerCycles: async () => [
                plannerCycle(1, 1000, { status: "PARTIAL", paid: 400, remaining: 600 }),
                plannerCycle(2, 300, { status: "PROJECTED" }),
                plannerCycle(3, 700, { direction: "CREDIT", status: "PAID", paid: 700, remaining: 0 }),
                plannerCycle(4, 50, { direction: "CREDIT" }),
                plannerCycle(5, 9000, { status: "UNRECORDED", remaining: 0 }),
                plannerCycle(6, 80, { direction: "CREDIT", status: "UNRECORDED", remaining: 0 }),
                plannerCycle(7, 500, { status: "TRANSFERRED", transferred: 500, remaining: 0 }),
            ],
        });
        expect(await totals(session, { offset: 0 })).toEqual({
            success: true,
            data: {
                toPay: 900, toReceive: 50, paid: 400, received: 700, projectedCount: 1,
                unrecorded: { count: 2, toPay: 9000, toReceive: 80 },
            },
        });
    });

    it("sem permissão, nega", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const loadPlannerCycles = vi.fn();
        const totals = makeGetPlannerTotals({ findSpaceAccess: async () => null, loadPlannerCycles });
        expect((await totals(session, { offset: 0 })).success).toBe(false);
        expect(loadPlannerCycles).not.toHaveBeenCalled();
    });
});
