import { describe, expect, it } from "vitest";
import { buildOneTimeAccount, buildOneTimeAccrual, type NewOneTimeAgreement } from "./one-time-agreement";

const data: NewOneTimeAgreement & { amount: number } = { nature: "PAY", name: " Conserto do carro ", amount: 85000, dueDate: "2027-01-31" };

describe("buildOneTimeAccount", () => {
    it("começa, termina e vence no dia escolhido, com o valor inteiro valendo nele", () => {
        const day = new Date("2027-01-31T00:00:00.000Z");
        expect(buildOneTimeAccount(data)).toEqual({
            name: "Conserto do carro",
            type: "PAYABLE",
            agreement: {
                isActive: true, frequency: "ONCE", interval: 1, startsAt: day, endsAt: day,
                rules: { create: { effectiveFrom: day, dueDay: 31, dueMonth: null, closingDay: null, closingMonth: null } },
                amountEntries: { create: { amount: 85000, effectiveAt: new Date(2027, 0, 31, 12), reason: "Valor inicial" } },
            },
        });
    });

    it("a receber vira direito", () => {
        expect(buildOneTimeAccount({ ...data, nature: "RECEIVE" }).type).toBe("RECEIVABLE");
    });

    it("sem valor definido, não grava linha no livro de valores", () => {
        expect("amountEntries" in buildOneTimeAccount({ ...data, amount: null }).agreement).toBe(false);
    });
});

describe("buildOneTimeAccrual", () => {
    it("a pagar, sai da conta do acordo para a categoria; a receber, o contrário", () => {
        expect(buildOneTimeAccrual(data, 60, 77)).toMatchObject({ type: "ACCRUAL", outOf: 60, into: 77, amount: 85000, dueDate: "2027-01-31", competenceDate: "2027-01-31" });
        expect(buildOneTimeAccrual({ ...data, nature: "RECEIVE" }, 60, 77)).toMatchObject({ outOf: 77, into: 60 });
    });
});
