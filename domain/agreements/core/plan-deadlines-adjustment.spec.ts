import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { AgreementContract } from "../models/agreement.schema";
import { normalizeDeadlines, planDeadlinesAdjustment } from "./plan-deadlines-adjustment";

describe("normalizeDeadlines", () => {
    it("mensal: descarta meses e, sem fechamento, o dia de fechamento", () => {
        assert.deepEqual(normalizeDeadlines("MONTHLY", { dueDay: 12, closingDay: 5, dueMonth: 3, closingMonth: 3 }, false), {
            dueDay: 12,
            dueMonth: null,
            closingDay: null,
            closingMonth: null,
        });
        assert.throws(() => normalizeDeadlines("MONTHLY", { dueDay: 12, closingDay: null }, true), /fechamento deve ser entre 1 e 31/);
        assert.throws(() => normalizeDeadlines("MONTHLY", { dueDay: 32 }, false), /vencimento deve ser entre 1 e 31/);
    });

    it("semanal usa dia da semana", () => {
        assert.equal(normalizeDeadlines("WEEKLY", { dueDay: 3 }, false).dueDay, 3);
        assert.throws(() => normalizeDeadlines("WEEKLY", { dueDay: 15 }, false), /dia da semana do vencimento/);
        assert.throws(() => normalizeDeadlines("WEEKLY", { dueDay: 3, closingDay: 7 }, true), /dia da semana do fechamento/);
    });

    it("anual exige dia e mês", () => {
        assert.throws(() => normalizeDeadlines("YEARLY", { dueDay: 20, dueMonth: null }, false), /mês de vencimento/);
        assert.throws(() => normalizeDeadlines("YEARLY", { dueDay: 20, dueMonth: 12, closingDay: 5 }, true), /mês de fechamento/);
        assert.deepEqual(
            normalizeDeadlines("YEARLY", { dueDay: 20, dueMonth: 12, closingDay: 5, closingMonth: 11 }, true),
            { dueDay: 20, dueMonth: 12, closingDay: 5, closingMonth: 11 },
        );
    });

    it("contrato de ocorrência única não tem prazo para ajustar", () => {
        assert.throws(() => normalizeDeadlines("ONCE", { dueDay: 1 }, false), /não permite/);
    });
});

describe("planDeadlinesAdjustment", () => {
    const contract: AgreementContract = {
        balanceId: 7,
        frequency: "MONTHLY",
        interval: 1,
        startsAt: "2026-01-01",
        endsAt: null,
        rules: [{ id: 1, dueDay: 15, dueMonth: null, closingDay: 10, closingMonth: null, effectiveFrom: "2026-01-01" }],
        amountEntries: [],
    };

    it("junta a regra normalizada e o dia em que ela passa a valer", () => {
        assert.deepEqual(
            planDeadlinesAdjustment({
                contract,
                deadlines: { dueDay: 12, closingDay: 5 },
                hasClosing: true,
                effective: { effectiveMode: "NEXT_CYCLE" },
                today: new Date(2026, 10, 17, 10),
                cycleEndOf: () => "2026-12-10",
            }),
            { effectiveFrom: "2026-12-11", rule: { dueDay: 12, dueMonth: null, closingDay: 5, closingMonth: null } },
        );
    });
});
