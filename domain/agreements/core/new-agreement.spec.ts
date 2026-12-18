import { describe, expect, it } from "vitest";
import { buildNewAgreement } from "./new-agreement";

const effectiveAt = new Date(2026, 1, 4, 10);
const initialAmount = { amount: 90000, effectiveAt, reason: "Limite inicial" };

describe("buildNewAgreement", () => {
    it("começa o contrato e a primeira regra no mesmo dia civil, em meia-noite UTC", () => {
        const day = new Date("2026-02-04T00:00:00.000Z");
        expect(
            buildNewAgreement({ startsOn: "2026-02-04", frequency: "MONTHLY", deadlines: { closingDay: 3, dueDay: 12 }, initialAmount }),
        ).toEqual({
            isActive: true,
            frequency: "MONTHLY",
            interval: 1,
            startsAt: day,
            endsAt: null,
            rules: { create: { effectiveFrom: day, dueDay: 12, dueMonth: null, closingDay: 3, closingMonth: null } },
            amountEntries: { create: initialAmount },
        });
    });

    it("aceita fim de vigência e intervalo", () => {
        const built = buildNewAgreement({
            startsOn: "2026-02-04",
            endsOn: "2026-05-04",
            frequency: "WEEKLY",
            interval: 2,
            deadlines: { dueDay: 3 },
            initialAmount,
        });
        expect(built.interval).toBe(2);
        expect(built.endsAt).toEqual(new Date("2026-05-04T00:00:00.000Z"));
    });
});
