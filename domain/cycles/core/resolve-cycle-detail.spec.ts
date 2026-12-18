import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { cycleNeighborhood, cycleRangeAt, cycleReference, resolveNeighborhood, toCycleSchedule } from "./resolve-cycle-detail";

/** Cartão que fecha dia 28 e vence dia 5. */
const agreement = (startsAt: string, endsAt: string | null = null) => ({
    balanceId: 62,
    balanceName: "Cartão",
    balanceType: "CREDIT" as const,
    isActive: true,
    frequency: "MONTHLY" as const,
    interval: 1,
    startsAt: new Date(startsAt),
    endsAt: endsAt ? new Date(endsAt) : null,
});
const rules = (effectiveFrom: string) => [
    { id: 1, agreementId: 62, dueDay: 5, dueMonth: null, closingDay: 28, closingMonth: null, effectiveFrom: new Date(effectiveFrom) },
];

describe("ciclo aberto quando nenhum é pedido", () => {
    const today = new Date(2026, 11, 12);
    const open = (startsAt: string, endsAt: string | null = null) => {
        const schedule = toCycleSchedule(agreement(startsAt, endsAt));
        const range = cycleRangeAt(cycleReference(today, schedule).date, schedule, rules(startsAt))!;
        return { range, ...resolveNeighborhood(range, schedule, rules(startsAt)) };
    };
    const contains = (range: { from: string; to: string }, date: string) => range.from <= date && date <= range.to;

    it("contrato em vigor abre no ciclo de hoje", () => {
        const { range, next } = open("2026-01-01");
        expect(contains(range, "2026-12-12")).toBe(true);
        expect(next).not.toBeNull();
    });

    it("contrato encerrado abre no último ciclo, sem próximo", () => {
        const { range, prev, next } = open("2026-01-01", "2026-06-30");
        expect(contains(range, "2026-06-30")).toBe(true);
        expect(next).toBeNull();
        expect(prev).not.toBeNull();
    });

    it("contrato que ainda não começou abre no primeiro ciclo, sem anterior", () => {
        const { range, prev } = open("2027-02-01");
        expect(contains(range, "2027-02-01")).toBe(true);
        expect(prev).toBeNull();
    });

    it("período fora da vigência é recusado", () => {
        const schedule = toCycleSchedule(agreement("2026-01-01", "2026-06-30"));
        const range = { from: "2026-11-29", to: "2026-12-28" };
        expect(() => resolveNeighborhood(range, schedule, rules("2026-01-01"))).toThrow(DomainError);
        expect(cycleNeighborhood(range).from.getDate()).toBe(28);
    });
});
