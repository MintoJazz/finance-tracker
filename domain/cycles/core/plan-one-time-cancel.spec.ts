import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { planOneTimeCancel } from "./plan-one-time-cancel";

const live = (id: number, type: LiveEntry["type"]): LiveEntry => ({ id, type, competenceDate: "2027-01-15", movements: [] });

describe("planOneTimeCancel", () => {
    it("estorna o que o acordo lançou; sem lançamento, nada", () => {
        expect(planOneTimeCancel([live(1, "ACCRUAL")]).map(({ id }) => id)).toEqual([1]);
        expect(planOneTimeCancel([])).toEqual([]);
    });

    it.each(["SETTLEMENT", "TRANSFER"] as const)("recusa com pagamento (%s)", (type) => {
        expect(() => planOneTimeCancel([live(1, "ACCRUAL"), live(2, type)])).toThrow(/Desfaça primeiro/);
    });
});
