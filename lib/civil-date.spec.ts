import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { shiftCivilRange } from "./civil-date";

describe("shiftCivilRange", () => {
    it("anda a mesma quantidade de dias, sem sobrepor nem deixar vão", () => {
        const range = { from: "2026-12-10", to: "2026-12-19" };
        assert.deepEqual(shiftCivilRange(range, 1), { from: "2026-12-20", to: "2026-12-29" });
        assert.deepEqual(shiftCivilRange(range, -1), { from: "2026-11-30", to: "2026-12-09" });
    });

    it("um dia só anda um dia, inclusive na virada do ano", () => {
        const range = { from: "2026-12-31", to: "2026-12-31" };
        assert.deepEqual(shiftCivilRange(range, 1), { from: "2027-01-01", to: "2027-01-01" });
    });

    it("período invertido anda um dia", () => {
        const range = { from: "2026-12-10", to: "2026-12-05" };
        assert.deepEqual(shiftCivilRange(range, 1), { from: "2026-12-11", to: "2026-12-06" });
    });
});
