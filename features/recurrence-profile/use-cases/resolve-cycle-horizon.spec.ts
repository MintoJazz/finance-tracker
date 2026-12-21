import { format } from "date-fns";
import { describe, expect, it } from "vitest";
import { resolveCycleHorizon } from "./resolve-cycle-horizon";

const monthly = { frequency: "MONTHLY" as const, startsAt: "2026-01-01", endsAt: null };
const today = new Date("2026-06-15T12:00:00");
const day = (date: Date) => format(date, "yyyy-MM-dd");

describe("resolveCycleHorizon", () => {
    it("contrato a termo usa a vigência, sem paginação", () => {
        const { from, to, horizon } = resolveCycleHorizon({ recurrence: { ...monthly, endsAt: "2026-12-31" }, filters: { offset: 3 }, today });
        expect([day(from), day(to)]).toEqual(["2026-01-01", "2026-12-31"]);
        expect(horizon).toMatchObject({ hasPagination: false, canPrev: false, canNext: false, offset: 0 });
    });

    it("período escolhido é marcado como personalizado", () => {
        const { from, to, horizon } = resolveCycleHorizon({ recurrence: monthly, filters: { from: "2026-03-01", to: "2026-05-31" }, today });
        expect([day(from), day(to)]).toEqual(["2026-03-01", "2026-05-31"]);
        expect(horizon).toMatchObject({ isCustom: true, from: "2026-03-01", to: "2026-05-31", hasPagination: true });
    });

    it("sem filtro usa o ano civil", () => {
        const { horizon } = resolveCycleHorizon({ recurrence: monthly, filters: {}, today });
        expect(horizon).toMatchObject({ label: "2026", offset: 0, canPrev: true, canNext: true, hasPagination: true });
    });

    it.each([
        ["2026-02-10", 0, "1º Tri 2026 (jan–mar)", "2026-01-01"],
        ["2026-06-15", 0, "2º Tri 2026 (abr–jun)", "2026-04-01"],
        ["2026-08-15", 0, "3º Tri 2026 (jul–set)", "2026-07-01"],
        ["2026-11-17", 0, "4º Tri 2026 (out–dez)", "2026-10-01"],
        ["2026-11-17", 1, "1º Tri 2027 (jan–mar)", "2027-01-01"],
        ["2026-02-10", -1, "4º Tri 2025 (out–dez)", "2025-10-01"],
    ])("semanal: %s offset %i => %s", (at, offset, label, start) => {
        const { from, horizon } = resolveCycleHorizon({ recurrence: { ...monthly, frequency: "WEEKLY" }, filters: { offset }, today: new Date(`${at}T12:00:00`) });
        expect(horizon).toMatchObject({ label, prevOffset: offset - 1, nextOffset: offset + 1 });
        expect(day(from)).toBe(start);
    });
});
