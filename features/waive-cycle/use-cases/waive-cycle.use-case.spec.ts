import { describe, expect, it } from "vitest";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import { makeWaiveCycle } from "./waive-cycle.use-case";

const ref = { type: "RECURRENCE", id: 40, from: "2026-12-01" } as const;

function setup(patch: Partial<CycleToPay> = {}, canManageBalances = true) {
    const calls: string[] = [];
    const waive = makeWaiveCycle({
        findSpaceAccess: async () => ({ canManageBalances }),
        runInTransaction: (work) =>
            work({
                lockBalance: async (_, id) => void calls.push(`trava ${id}`),
                loadCycle: async () => ({ cycle: { ref, to: "2026-12-31", dueDate: "2026-12-10", description: "Luz", direction: "DEBIT", hasEntries: false, remaining: 0, expected: 2190, categoryId: 7, competence: null, ...patch } }),
                createEntry: async (_, { type, dueDate, competenceDate, movements }) => {
                    calls.push([type, dueDate, competenceDate, ...movements.map(({ balanceId, amount }) => `${balanceId}:${amount}`)].join(" "));
                    return { id: 1 };
                },
            }),
        now: () => new Date(2026, 11, 30),
    });
    return { waive: () => waive({ partyId: 10, contextId: 1 }, ref), calls };
}

describe("makeWaiveCycle", () => {
    it("trava o acordo e grava só o ajuste de valor zero", async () => {
        const { waive, calls } = setup();
        expect(await waive()).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "ADJUSTMENT 2026-12-30 2026-12-01 40:0"]);
    });

    it("ciclo que ganhou registro: recusa sem gravar", async () => {
        const { waive, calls } = setup({ hasEntries: true });
        expect(await waive()).toMatchObject({ success: false, error: expect.stringMatching(/já tem registro/) });
        expect(calls).toEqual(["trava 40"]);
    });

    it("sem permissão, nem lê", async () => {
        const { waive, calls } = setup({}, false);
        expect(await waive()).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
        expect(calls).toEqual([]);
    });
});
