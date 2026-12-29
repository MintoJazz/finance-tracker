import { describe, expect, it, vi } from "vitest";
import type { PlannerRecurrence } from "../types";
import { makeListPlannerRecurrences } from "./list-planner-recurrences.use-case";

const session = { partyId: 5, contextId: 100 };
const item = (name: string) => ({ isEnabled: true, recurrence: { name } }) as PlannerRecurrence;

describe("makeListPlannerRecurrences", () => {
    it("ordena por nome em português", async () => {
        const listAllRecurrences = vi.fn(async () => [item("Zelador"), item("Água"), item("Aluguel")]);
        const list = makeListPlannerRecurrences({ findSpaceAccess: async () => ({ canViewBalances: true }), listAllRecurrences });
        const result = await list(session);
        if (!result.success) throw new Error(result.error);
        expect(result.data.map(({ recurrence }) => recurrence.name)).toEqual(["Água", "Aluguel", "Zelador"]);
        expect(listAllRecurrences).toHaveBeenCalledWith(100);
    });

    it("sem permissão, nega", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const listAllRecurrences = vi.fn();
        const list = makeListPlannerRecurrences({ findSpaceAccess: async () => ({ canViewBalances: false }), listAllRecurrences });
        expect((await list(session)).success).toBe(false);
        expect(listAllRecurrences).not.toHaveBeenCalled();
    });
});
