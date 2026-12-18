import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { resolveEffectiveDate } from "@/domain/agreements/core/effective-date";
import type { AgreementRule } from "@/domain/agreements/models/agreement.schema";
import { resolveCycleEnd, type CycleContract } from "./cycle-end";

// 2026-11-17 é terça-feira
const today = new Date(2026, 10, 17, 10);

const rule = (over: Partial<AgreementRule> = {}): AgreementRule => ({
    id: 1,
    dueDay: 20,
    dueMonth: null,
    closingDay: null,
    closingMonth: null,
    effectiveFrom: "2026-01-01",
    ...over,
});

const contract = (frequency: CycleContract["frequency"]): CycleContract => ({
    balanceId: 1,
    frequency,
    interval: 1,
    startsAt: "2026-01-01",
    endsAt: null,
});

/** "A partir do próximo ciclo": vigência calculada no motor de ciclos real. */
const nextCycle = (rules: AgreementRule[], frequency: CycleContract["frequency"] = "MONTHLY", on = today) =>
    resolveEffectiveDate({
        mode: "NEXT_CYCLE",
        today: on,
        rules,
        cycleEndOf: (active, day) => resolveCycleEnd(contract(frequency), active, day),
    });

describe("resolveCycleEnd", () => {
    it("mensal sem fechamento: o próximo ciclo começa no dia 1º", () => {
        assert.equal(nextCycle([rule()]), "2026-12-01");
    });

    it("mensal com fechamento já passado (dia 10): dia 11 do próximo mês", () => {
        assert.equal(nextCycle([rule({ closingDay: 10, dueDay: 15 })]), "2026-12-11");
    });

    it("mensal com fechamento ainda por vir (dia 25): dia 26 deste mês", () => {
        assert.equal(nextCycle([rule({ closingDay: 25, dueDay: 28 })]), "2026-11-26");
    });

    it("usa a regra vigente hoje, não uma regra futura", () => {
        const future = rule({ id: 2, closingDay: 3, dueDay: 8, effectiveFrom: "2026-12-01" });
        assert.equal(nextCycle([rule({ closingDay: 25, dueDay: 28 }), future]), "2026-11-26");
    });

    it("semanal: dia seguinte ao fechamento da semana", () => {
        assert.equal(nextCycle([rule({ closingDay: 5, dueDay: 6 })], "WEEKLY"), "2026-11-21");
    });

    it("anual: dia seguinte ao fechamento do ano corrente", () => {
        assert.equal(nextCycle([rule({ dueDay: 20, dueMonth: 12 })], "YEARLY"), "2026-12-21");
    });

    it("vira o ano", () => {
        assert.equal(nextCycle([rule()], "MONTHLY", new Date(2026, 11, 20, 10)), "2027-01-01");
    });
});
