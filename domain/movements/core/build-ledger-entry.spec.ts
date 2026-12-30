import { describe, expect, it } from "vitest";
import type { NewEntry } from "@/domain/movements/models/entry.schema";
import { buildLedgerEntry } from "./build-ledger-entry";
import { MovementDomainError } from "./movement-errors";

const base: NewEntry = {
    type: "SETTLEMENT",
    outOf: 3,
    into: 40,
    amount: 2190,
    description: "  Streaming  ",
    dueDate: "2026-12-30",
    competenceDate: "2026-12-10",
};

describe("buildLedgerEntry", () => {
    it.each(["ACCRUAL", "SETTLEMENT", "TRANSFER"] as const)("%s: o valor sai de uma conta e entra na outra", (type) => {
        expect(buildLedgerEntry({ ...base, type })).toEqual({
            type,
            description: "Streaming",
            dueDate: "2026-12-30",
            competenceDate: "2026-12-10",
            movements: [
                { balanceId: 3, amount: -2190, direction: "DEBIT" },
                { balanceId: 40, amount: 2190, direction: "CREDIT" },
            ],
        });
    });

    it("recusa a mesma conta dos dois lados", () => {
        expect(() => buildLedgerEntry({ ...base, into: 3 })).toThrow(MovementDomainError);
    });

    it.each([0, -100, 10.5])("recusa o valor %s", (amount) => {
        expect(() => buildLedgerEntry({ ...base, amount })).toThrow(MovementDomainError);
    });
});
