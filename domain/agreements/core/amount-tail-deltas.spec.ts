import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import { sumEffectiveAmount } from "./agreement-ledger";
import { buildAgreementAmountAdjustmentDeltas } from "./amount-tail-deltas";

describe("buildAgreementAmountAdjustmentDeltas", () => {
    it("gera deltas append-only compensando resto antigo para igualar a nova cauda em aberto", () => {
        const existing = [
            { amount: 3333, effectiveAt: "2030-11-15" },
            { amount: 1, effectiveAt: "2031-01-15" },
        ];
        const tail = [
            { date: "2030-11-15", amount: 5000 },
            { date: "2030-12-15", amount: 5000 },
            { date: "2031-01-15", amount: 5000 },
            { date: "2031-02-15", amount: 5000 },
        ];

        const deltas = buildAgreementAmountAdjustmentDeltas(existing, tail, "Ajuste");
        assert.deepEqual(
            deltas.map((d) => d.amount),
            [1667, -1]
        );

        const combined = [...existing, ...deltas.map((d) => ({ amount: d.amount, effectiveAt: toCivilString(d.effectiveAt) }))];
        for (const point of tail) {
            assert.equal(
                sumEffectiveAmount(combined, civilToLocalNoon(point.date)),
                point.amount
            );
        }
    });

    it("é idempotente quando os valores da cauda já correspondem ao ledger existente", () => {
        const existing = [
            { amount: 3333, effectiveAt: "2030-11-15" },
            { amount: 1, effectiveAt: "2031-01-15" },
        ];
        const tail = [
            { date: "2030-11-15", amount: 3333 },
            { date: "2030-12-15", amount: 3333 },
            { date: "2031-01-15", amount: 3334 },
        ];

        assert.deepEqual(buildAgreementAmountAdjustmentDeltas(existing, tail, "Ajuste"), []);
    });
});
