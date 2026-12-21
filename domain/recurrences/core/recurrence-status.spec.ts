import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { getRecurrenceStatus } from "./recurrence-status";

describe("getRecurrenceStatus", () => {
    it("desativada vence atraso; atraso vence ativa; situação pronta é respeitada", () => {
        assert.equal(getRecurrenceStatus({ isActive: false, isOverdue: true }), "INACTIVE");
        assert.equal(getRecurrenceStatus({ isActive: true, isOverdue: true }), "OVERDUE");
        assert.equal(getRecurrenceStatus({ isActive: true, isOverdue: false }), "ACTIVE");
        assert.equal(getRecurrenceStatus({ isActive: true, isOverdue: false, status: "OVERDUE" }), "OVERDUE");
    });
});
