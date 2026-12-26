import { describe, expect, it } from "vitest";
import { toDirectEntryCreateData } from "./direct-entry-write.mapper";

describe("toDirectEntryCreateData", () => {
    it("grava as datas civis ao meio-dia UTC", () => {
        const data = toDirectEntryCreateData({
            description: "Padaria",
            type: "DIRECT",
            dueDate: "2026-03-05",
            competenceDate: "2026-02-21",
            movements: [
                { balanceId: 1, amount: -10, direction: "DEBIT" },
                { balanceId: 2, amount: 10, direction: "CREDIT" },
            ],
        });
        expect(data.dueDate.toISOString()).toBe("2026-03-05T12:00:00.000Z");
        expect(data.competanceDate.toISOString()).toBe("2026-02-21T12:00:00.000Z");
        expect(data.movements.create).toHaveLength(2);
    });
});
