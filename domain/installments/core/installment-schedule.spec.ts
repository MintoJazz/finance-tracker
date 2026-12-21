import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { InstallmentDomainError } from "@/domain/installments/core/installment-errors";
import {
    buildInstallmentSchedule,
    calculateInstallmentCycleHorizon,
    splitInstallmentAmounts,
} from "@/domain/installments/core/installment-schedule";

const sum = (values: number[]) => values.reduce((acc, v) => acc + v, 0);

describe("splitInstallmentAmounts", () => {
    it("divisão exata: todas as parcelas iguais", () => {
        assert.deepEqual(splitInstallmentAmounts(30000, 3), [10000, 10000, 10000]);
    });

    it("com resto: as primeiras valem floor e a última absorve a diferença", () => {
        assert.deepEqual(splitInstallmentAmounts(10000, 3), [3333, 3333, 3334]);
        assert.deepEqual(splitInstallmentAmounts(1000, 7), [142, 142, 142, 142, 142, 142, 148]);
    });

    it("a soma é sempre o total, de 2 a 120 parcelas", () => {
        for (const count of [2, 3, 7, 12, 59, 120]) {
            for (const total of [1, 99, 10000, 123457, 999999]) {
                const amounts = splitInstallmentAmounts(total, count);
                assert.equal(amounts.length, count);
                assert.equal(sum(amounts), total);
                assert.ok(amounts.every((a) => a >= 0));
            }
        }
    });

    it("total menor que o número de parcelas: parcelas zeradas e a última com o total", () => {
        assert.deepEqual(splitInstallmentAmounts(2, 3), [0, 0, 2]);
    });

    it("rejeita total e quantidade inválidos", () => {
        assert.throws(() => splitInstallmentAmounts(0, 3), InstallmentDomainError);
        assert.throws(() => splitInstallmentAmounts(100.5, 3), InstallmentDomainError);
        assert.throws(() => splitInstallmentAmounts(100, 0), InstallmentDomainError);
        assert.throws(() => splitInstallmentAmounts(100, 2.5), InstallmentDomainError);
    });
});

describe("buildInstallmentSchedule", () => {
    it("datas mês a mês a partir da primeira, numeradas de 1 a N", () => {
        const schedule = buildInstallmentSchedule({
            firstDate: "2030-11-15",
            total: 30000,
            count: 3,
        });
        assert.deepEqual(
            schedule.map((s) => [s.number, s.date, s.amount]),
            [
                [1, "2030-11-15", 10000],
                [2, "2030-12-15", 10000],
                [3, "2031-01-15", 10000],
            ]
        );
    });

    it("dia 31 é limitado ao fim do mês sem acumular deslocamento", () => {
        const schedule = buildInstallmentSchedule({
            firstDate: "2031-01-31",
            total: 40000,
            count: 4,
        });
        assert.deepEqual(
            schedule.map((s) => s.date),
            ["2031-01-31", "2031-02-28", "2031-03-31", "2031-04-30"]
        );
    });

    it("ano bissexto e virada de ano", () => {
        const schedule = buildInstallmentSchedule({
            firstDate: "2027-12-31",
            total: 300,
            count: 3,
        });
        assert.deepEqual(
            schedule.map((s) => s.date),
            ["2027-12-31", "2028-01-31", "2028-02-29"]
        );
    });

    it("120 parcelas: a última data é 119 meses depois da primeira", () => {
        const schedule = buildInstallmentSchedule({
            firstDate: "2030-01-10",
            total: 1200000,
            count: 120,
        });
        assert.equal(schedule.length, 120);
        assert.equal(schedule[119].date, "2039-12-10");
        assert.equal(sum(schedule.map((s) => s.amount)), 1200000);
    });
});

describe("calculateInstallmentCycleHorizon", () => {
    const TODAY = new Date(2026, 11, 12, 12);

    it("mantém 12x que cruzam ano numa única página a partir da data de início, mesmo com parcelas já pagas", () => {
        // 12x: Fev/2026 .. Jan/2027; 9 pagas, 1 atrasada em Nov/2026
        const horizon = calculateInstallmentCycleHorizon({
            totalInstallments: 12,
            nextDueDate: "2026-11-10",
            endsAt: "2027-01-10",
            offset: 0,
            today: TODAY,
        });

        assert.deepEqual(horizon, {
            label: "Fev/2026 – Jan/2027",
            offset: 0,
            canPrev: false,
            canNext: false,
            prevOffset: 0,
            nextOffset: 0,
            from: "2026-02-01",
            to: "2027-01-31",
            hasPagination: false,
        });
    });

    it("em parcelamento longo, agrupa de 12 em 12 a partir do início e abre no bloco de nextDueDate", () => {
        // 30x: Fev/2026 .. Jul/2028; 1ª atrasada na parcela 13 (Fev/2027) -> bloco do meio
        const base = {
            totalInstallments: 30,
            nextDueDate: "2027-02-15",
            endsAt: "2028-07-15",
            today: TODAY,
        };

        const current = calculateInstallmentCycleHorizon({ ...base, offset: 0 });
        assert.deepEqual(
            [current.label, current.from, current.to, current.canPrev, current.canNext, current.hasPagination],
            ["Fev/2027 – Jan/2028", "2027-02-01", "2028-01-31", true, true, true]
        );

        const prev = calculateInstallmentCycleHorizon({ ...base, offset: -1 });
        assert.deepEqual(
            [prev.label, prev.from, prev.to, prev.offset, prev.canPrev, prev.canNext],
            ["Fev/2026 – Jan/2027", "2026-02-01", "2027-01-31", -1, false, true]
        );

        const next = calculateInstallmentCycleHorizon({ ...base, offset: 1 });
        assert.deepEqual(
            [next.label, next.from, next.to, next.offset, next.canPrev, next.canNext],
            ["Fev/2028 – Jan/2029", "2028-02-01", "2029-01-31", 1, true, false]
        );

        // Offsets fora do intervalo são limitados aos extremos
        assert.equal(calculateInstallmentCycleHorizon({ ...base, offset: -10 }).offset, -1);
        assert.equal(calculateInstallmentCycleHorizon({ ...base, offset: 10 }).offset, 1);
    });

    it("usa rótulo só com o ano quando o bloco coincide com Jan–Dez do mesmo ano", () => {
        const horizon = calculateInstallmentCycleHorizon({
            totalInstallments: 12,
            nextDueDate: "2026-06-10",
            endsAt: "2026-12-10",
            offset: 0,
            today: TODAY,
        });

        assert.equal(horizon.label, "2026");
        assert.equal(horizon.from, "2026-01-01");
        assert.equal(horizon.to, "2026-12-31");
        assert.equal(horizon.hasPagination, false);
    });

    it("quitado (nextDueDate nulo): abre no último bloco a partir do início", () => {
        const paid12 = calculateInstallmentCycleHorizon({
            totalInstallments: 12,
            nextDueDate: null,
            endsAt: "2024-03-10",
            offset: 0,
            today: TODAY,
        });
        assert.deepEqual(
            [paid12.label, paid12.from, paid12.to, paid12.hasPagination],
            ["Abr/2023 – Mar/2024", "2023-04-01", "2024-03-31", false]
        );

        const paid24 = calculateInstallmentCycleHorizon({
            totalInstallments: 24,
            nextDueDate: null,
            endsAt: "2025-12-10",
            offset: 0,
            today: TODAY,
        });
        assert.deepEqual(
            [paid24.label, paid24.canPrev, paid24.canNext, paid24.prevOffset],
            ["2025", true, false, -1]
        );

        const paid24Prev = calculateInstallmentCycleHorizon({
            totalInstallments: 24,
            nextDueDate: null,
            endsAt: "2025-12-10",
            offset: -1,
            today: TODAY,
        });
        assert.deepEqual(
            [paid24Prev.label, paid24Prev.canPrev, paid24Prev.canNext],
            ["2024", false, true]
        );
    });

    it("calcula fim de fevereiro corretamente em ano bissexto e comum", () => {
        const leap = calculateInstallmentCycleHorizon({
            totalInstallments: 12,
            nextDueDate: "2027-03-10",
            endsAt: "2028-02-10",
            offset: 0,
            today: TODAY,
        });
        assert.equal(leap.to, "2028-02-29");

        const common = calculateInstallmentCycleHorizon({
            totalInstallments: 12,
            nextDueDate: "2026-03-10",
            endsAt: "2027-02-10",
            offset: 0,
            today: TODAY,
        });
        assert.equal(common.to, "2027-02-28");
    });

    it("sem parcelas: devolve janela de 12 meses a partir do mês atual sem paginação", () => {
        const horizon = calculateInstallmentCycleHorizon({
            totalInstallments: 0,
            nextDueDate: null,
            endsAt: null,
            offset: 2,
            today: TODAY,
        });

        assert.deepEqual(horizon, {
            label: "Dez/2026 – Nov/2027",
            offset: 0,
            canPrev: false,
            canNext: false,
            prevOffset: 0,
            nextOffset: 0,
            from: "2026-12-01",
            to: "2027-11-30",
            hasPagination: false,
        });
    });
});
