import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { resolveEffectiveDate, type ResolveEffectiveDateParams } from "./effective-date";

const today = new Date(2026, 10, 17, 10);
const rules = [{ effectiveFrom: "2026-01-01" }];

const resolve = (over: Partial<ResolveEffectiveDateParams<{ effectiveFrom: string }>>) =>
    resolveEffectiveDate({ mode: "NOW", today, rules, cycleEndOf: () => "2026-11-30", ...over });

describe("resolveEffectiveDate", () => {
    it("NOW devolve hoje", () => {
        assert.equal(resolve({ mode: "NOW" }), "2026-11-17");
    });

    it("DATE aceita hoje e futuro, recusa passado e ausência", () => {
        assert.equal(resolve({ mode: "DATE", effectiveFrom: "2026-11-17" }), "2026-11-17");
        assert.equal(resolve({ mode: "DATE", effectiveFrom: "2027-02-01" }), "2027-02-01");
        assert.throws(() => resolve({ mode: "DATE", effectiveFrom: "2026-11-16" }), /passado/);
        assert.throws(() => resolve({ mode: "DATE", effectiveFrom: null }), DomainError);
    });

    it("NEXT_CYCLE é o dia seguinte ao fim do ciclo da regra vigente hoje", () => {
        const asked: unknown[] = [];
        const result = resolve({
            mode: "NEXT_CYCLE",
            rules: [...rules, { effectiveFrom: "2027-01-01" }],
            cycleEndOf: (rule, day) => (asked.push([rule.effectiveFrom, day]), "2026-11-30"),
        });
        assert.equal(result, "2026-12-01");
        assert.deepEqual(asked, [["2026-01-01", "2026-11-17"]]);
    });

    it("NEXT_CYCLE sem regra falha com mensagem clara", () => {
        assert.throws(() => resolve({ mode: "NEXT_CYCLE", rules: [] }), /regra de ciclo/);
    });
});
