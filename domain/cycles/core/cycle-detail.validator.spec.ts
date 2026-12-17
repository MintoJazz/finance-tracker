import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CycleDetailValidator } from "./cycle-detail.validator";
import { CycleWindowEngine } from "./cycle-window.engine";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const agreement = { frequency: "MONTHLY" as const, interval: 1, startsAt: new Date(2026, 0, 1), endsAt: new Date(2026, 2, 31) };
const windows = CycleWindowEngine.generateWindows({
    agreement,
    rules: [{ id: 1, agreementId: 1, dueDay: 10, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: day("2026-01-01") }],
    window: { from: new Date(2026, 0, 1), to: new Date(2026, 2, 31) },
    anchorMode: "OVERLAP",
});
const validate = (from: string, to: string) =>
    CycleDetailValidator.validateAndExtractNeighborhood({ requestedRange: { from, to }, agreement, generatedWindows: windows });
const code = (result: ReturnType<typeof validate>) => (result.ok ? null : result.error.code);

describe("CycleDetailValidator", () => {
    it("devolve o ciclo pedido com os vizinhos", () => {
        const result = validate("2026-02-01", "2026-02-28");
        assert.ok(result.ok);
        assert.equal(result.value.prev?.range.from, "2026-01-01");
        assert.equal(result.value.current.range.from, "2026-02-01");
        assert.equal(result.value.next?.range.from, "2026-03-01");
    });

    it("primeiro ciclo não tem anterior", () => {
        const result = validate("2026-01-01", "2026-01-31");
        assert.ok(result.ok);
        assert.equal(result.value.prev, null);
    });

    it("recusa ordem invertida, fora da vigência e janela que não é um ciclo", () => {
        assert.equal(code(validate("2026-02-28", "2026-02-01")), "INVALID_RANGE_ORDER");
        assert.equal(code(validate("2026-05-01", "2026-05-31")), "OUT_OF_AGREEMENT_BOUNDS");
        assert.equal(code(validate("2026-02-02", "2026-02-20")), "NON_CANONICAL_CYCLE_WINDOW");
    });
});
