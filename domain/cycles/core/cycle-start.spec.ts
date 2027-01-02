import { describe, expect, it } from "vitest";
import { CycleWindowEngine } from "./cycle-window.engine";
import { resolveCycleStart } from "./cycle-start";

const createdAt = new Date(2027, 0, 2);
const rule = { id: 1, agreementId: 5, dueDay: 9, dueMonth: null, closingDay: 1, closingMonth: null, effectiveFrom: createdAt };
const windows = (balanceType: "CREDIT" | "PAYABLE", from: Date, to: Date) =>
    CycleWindowEngine.generateWindows({
        agreement: { frequency: "MONTHLY", interval: 1, startsAt: resolveCycleStart(balanceType, createdAt), endsAt: null },
        rules: [rule],
        window: { from, to },
        anchorMode: "OVERLAP",
    }).map(({ range, dueDate }) => [range.from, range.to, dueDate.getDate()]);

describe("resolveCycleStart", () => {
    it("o cartão tem as faturas anteriores ao cadastro, com os prazos mais antigos dele", () => {
        expect(windows("CREDIT", new Date(2026, 11, 15), new Date(2026, 11, 15))).toEqual([["2026-12-02", "2027-01-01", 9]]);
        expect(windows("CREDIT", new Date(2019, 4, 10), new Date(2019, 4, 10))).toEqual([["2019-05-02", "2019-06-01", 9]]);
    });

    it("gera só as da janela pedida", () => {
        expect(windows("CREDIT", new Date(2026, 9, 10), new Date(2026, 11, 10))).toHaveLength(3);
    });

    it("as outras contas continuam começando com o contrato", () => {
        expect(windows("PAYABLE", new Date(2026, 11, 15), new Date(2026, 11, 15))).toEqual([]);
    });
});
