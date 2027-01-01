import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { makeUndoCycleWaiver } from "./undo-cycle-waiver.use-case";

const live = (id: number, type: LiveEntry["type"], amount: number): LiveEntry => ({ id, type, competenceDate: "2026-12-01", movements: [{ balanceId: 40, amount }] });

function setup(entries: LiveEntry[], canManageBalances = true) {
    const calls: string[] = [];
    const undo = makeUndoCycleWaiver({
        findSpaceAccess: async () => ({ canManageBalances }),
        runInTransaction: (work) =>
            work({
                lockBalance: async (_, id) => void calls.push(`trava ${id}`),
                loadCycle: async () => ({ period: { from: "2026-12-01", to: "2026-12-31" } }),
                listLiveEntries: async (id, _, period) => {
                    calls.push(`lista ${id} de ${period?.from}`);
                    return entries;
                },
                createReversal: async (_, id) => {
                    calls.push(`estorna ${id}`);
                    return { id: id + 100 };
                },
            }),
    });
    return { undo: () => undo({ partyId: 10, contextId: 1 }, { type: "RECURRENCE", id: 40, from: "2026-12-01" }), calls };
}

describe("makeUndoCycleWaiver", () => {
    it("trava, lê o ciclo e estorna a dispensa", async () => {
        const { undo, calls } = setup([live(5, "ADJUSTMENT", 0)]);
        expect(await undo()).toMatchObject({ success: true });
        expect(calls).toEqual(["trava 40", "lista 40 de 2026-12-01", "estorna 5"]);
    });

    it("ciclo que não está dispensado: recusa sem estornar", async () => {
        const { undo, calls } = setup([live(5, "ACCRUAL", -500)]);
        expect(await undo()).toMatchObject({ success: false, error: expect.stringMatching(/não está dispensado/) });
        expect(calls).not.toContain("estorna 5");
    });

    it("sem permissão, nem lê", async () => {
        const { undo, calls } = setup([live(5, "ADJUSTMENT", 0)], false);
        expect(await undo()).toMatchObject({ success: false, error: expect.stringMatching(/Sem permissão/) });
        expect(calls).toEqual([]);
    });
});
