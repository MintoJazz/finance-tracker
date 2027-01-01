import { describe, expect, it } from "vitest";
import { buildCycleWaiver } from "./build-cycle-waiver";

describe("buildCycleWaiver", () => {
    it("um ajuste com um único movimento de valor zero, na conta do acordo", () => {
        expect(buildCycleWaiver({ balanceId: 40, description: " Não houve cobrança: Luz ", dueDate: "2026-12-30", competenceDate: "2026-12-01" })).toEqual({
            type: "ADJUSTMENT", description: "Não houve cobrança: Luz", dueDate: "2026-12-30", competenceDate: "2026-12-01",
            movements: [{ balanceId: 40, amount: 0, direction: "CREDIT" }],
        });
    });
});
