import { describe, expect, it } from "vitest";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { makeGetCycleBill } from "./get-cycle-bill.use-case";

const ref = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;
const open = (patch: Partial<CycleToPay> = {}, canManageBalances = true) =>
    makeGetCycleBill({
        findSpaceAccess: async () => ({ canManageBalances }),
        runInTransaction: (work) =>
            work({ loadCycle: async () => ({ cycle: { ref, to: "2026-12-31", dueDate: "2026-12-10", description: "Luz", direction: "DEBIT", hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null, ...patch } }) }),
        now: () => new Date(2026, 11, 30),
    })({ partyId: 10, contextId: 1 }, ref);

describe("makeGetCycleBill", () => {
    it("traz o valor previsto e diz se falta a categoria", async () => {
        expect(await open()).toEqual({ success: true, data: { name: "Luz", direction: "DEBIT", dueDate: "2026-12-10", expected: 2190, needsCategory: false } });
        expect(await open({ categoryId: null, expected: 0 })).toMatchObject({ data: { expected: 0, needsCategory: true } });
    });

    it("recusa o ciclo que já tem registro e quem não pode registrar", async () => {
        expect(await open({ hasEntries: true })).toMatchObject({ success: false, error: expect.stringMatching(/já tem registro/) });
        expect(await open({}, false)).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
    });
});
