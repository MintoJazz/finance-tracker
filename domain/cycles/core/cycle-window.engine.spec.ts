import type { CycleRuleRecord } from "@/domain/cycles/core/cycle.types";
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { format } from "date-fns";
import { CycleWindowEngine } from "./cycle-window.engine";

describe("CycleWindowEngine", () => {
    it("normaliza colunas @db.Date (meia-noite UTC) sem deslocar -1 dia em fuso local", () => {
        const startsAtUtc = new Date("2026-11-01T00:00:00.000Z");
        const endsAtUtc = new Date("2026-12-31T00:00:00.000Z");
        const rules: CycleRuleRecord[] = [
            {
                id: 1,
                agreementId: 10,
                dueDay: 10,
                dueMonth: null,
                closingDay: null,
                closingMonth: null,
                effectiveFrom: startsAtUtc,
            },
        ];

        const windows = CycleWindowEngine.generateWindows({
            agreement: {
                frequency: "MONTHLY",
                interval: 1,
                startsAt: startsAtUtc,
                endsAt: endsAtUtc,
            },
            rules,
            window: {
                from: new Date("2026-10-01T00:00:00.000Z"),
                to: new Date("2027-01-31T00:00:00.000Z"),
            },
            anchorMode: "OVERLAP",
        });

        assert.equal(windows.length, 2);
        assert.deepEqual(windows[0].range, { from: "2026-11-01", to: "2026-11-30" });
        assert.equal(format(windows[0].dueDate, "yyyy-MM-dd"), "2026-11-10");
        assert.deepEqual(windows[1].range, { from: "2026-12-01", to: "2026-12-31" });
        assert.equal(format(windows[1].dueDate, "yyyy-MM-dd"), "2026-12-10");
    });

    it("mantém paridade do ciclo ponte quando resolveWindowForDate é chamado exatamente em endsAt", () => {
        const agreement = {
            frequency: "MONTHLY" as const,
            interval: 1,
            startsAt: new Date("2026-01-01T00:00:00.000Z"),
            endsAt: null,
        };
        const rules: CycleRuleRecord[] = [
            {
                id: 1,
                agreementId: 20,
                dueDay: 10,
                dueMonth: null,
                closingDay: 5,
                closingMonth: null,
                effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
            },
            {
                id: 2,
                agreementId: 20,
                dueDay: 25,
                dueMonth: null,
                closingDay: 20,
                closingMonth: null,
                effectiveFrom: new Date("2026-03-10T00:00:00.000Z"),
            },
        ];

        const windows = CycleWindowEngine.generateWindows({
            agreement,
            rules,
            window: {
                from: new Date("2026-02-01T00:00:00.000Z"),
                to: new Date("2026-04-30T00:00:00.000Z"),
            },
            anchorMode: "OVERLAP",
        });

        // Ciclo ponte esperado: de 06/mar (dia seguinte ao fechamento dia 5) até 20/mar (novo fechamento)
        const bridge = windows.find((w) => w.range.to === "2026-03-20");
        assert.ok(bridge, "deve gerar ciclo ponte encerrando em 2026-03-20");
        assert.equal(bridge.range.from, "2026-03-06");
        assert.equal(bridge.isBridgeCycle, true);

        // Chamar resolveWindowForDate exatamente no último dia (endsAt = 2026-03-20) deve retornar a mesma range
        const resolvedAtEnd = CycleWindowEngine.resolveWindowForDate(
            new Date("2026-03-20T00:00:00.000Z"),
            agreement,
            rules
        );
        assert.ok(resolvedAtEnd);
        assert.deepEqual(resolvedAtEnd.range, bridge.range);
        assert.equal(resolvedAtEnd.isBridgeCycle, true);
    });
    it("o 1º ciclo começa exatamente no início do contrato, nunca num fechamento anterior a ele (DIR-DOM-015)", () => {
        // Início 01/01, fecha dia 5, vence dia 18: a geometria do mês daria 06/12 a 05/01.
        const windows = CycleWindowEngine.generateWindows({
            agreement: {
                frequency: "MONTHLY",
                interval: 1,
                startsAt: new Date("2026-01-01T00:00:00.000Z"),
                endsAt: null,
            },
            rules: [
                {
                    id: 1,
                    agreementId: 55,
                    dueDay: 18,
                    dueMonth: null,
                    closingDay: 5,
                    closingMonth: null,
                    effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
                },
            ],
            window: {
                from: new Date("2026-01-01T00:00:00.000Z"),
                to: new Date("2026-03-31T00:00:00.000Z"),
            },
        });

        assert.deepEqual(windows[0].range, { from: "2026-01-01", to: "2026-01-05" });
        assert.equal(format(windows[0].dueDate, "yyyy-MM-dd"), "2026-01-18");
        assert.deepEqual(windows[1].range, { from: "2026-01-06", to: "2026-02-05" });
    });
});

describe("CycleWindowEngine - contrato pontual", () => {
    it("ONCE gera exatamente 1 ciclo, qualquer que seja o horizonte (DIR-DB-042)", () => {
        const date = new Date("2026-03-15T00:00:00.000Z");
        const windows = CycleWindowEngine.generateWindows({
            agreement: { frequency: "ONCE", interval: 1, startsAt: date, endsAt: date },
            rules: [{ id: 1, agreementId: 1, dueDay: 15, dueMonth: null, closingDay: null, closingMonth: null, effectiveFrom: date }],
            window: { from: new Date("2025-01-01T00:00:00.000Z"), to: new Date("2027-12-31T00:00:00.000Z") },
            anchorMode: "OVERLAP",
        });
        assert.equal(windows.length, 1);
        assert.equal(format(windows[0].dueDate, "yyyy-MM-dd"), "2026-03-15");
    });
});
