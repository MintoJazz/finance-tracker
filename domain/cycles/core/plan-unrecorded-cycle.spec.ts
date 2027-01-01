import { describe, expect, it } from "vitest";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import type { CycleToPay } from "./plan-cycle-payment";
import { planCycleBill, planCycleWaiver, planWaiverUndo, unrecordedCycleBlocker } from "./plan-unrecorded-cycle";

const TODAY = "2026-12-30";

/** Recorrência 40 de R$ 21,90 que venceu em 10/12, categoria 7, sem lançamento. */
const cycle = (patch: Partial<CycleToPay> = {}): CycleToPay => ({
    ref: { type: "RECURRENCE", id: 40, from: "2026-12-01" },
    to: "2026-12-31",
    dueDate: "2026-12-10",
    description: "Luz",
    direction: "DEBIT",
    hasEntries: false,
    remaining: 0,
    expected: 2190,
    categoryId: 7,
    competence: null,
    ...patch,
});

const BLOCKED: [string, Partial<CycleToPay>, RegExp][] = [
    ["com registro", { hasEntries: true }, /já tem registro/],
    ["que vence hoje", { dueDate: TODAY }, /ainda não venceu/],
    ["de um lançamento marcado", { ref: { type: "ONE_TIME", id: 40, from: "2026-12-01" } }, /recorrência/],
];

describe("unrecordedCycleBlocker", () => {
    it("aceita o vencido sem registro", () => expect(unrecordedCycleBlocker(cycle(), TODAY)).toBeNull());

    it.each(BLOCKED)("recusa o ciclo %s, na leitura e nas duas escritas", (_name, patch, message) => {
        expect(unrecordedCycleBlocker(cycle(patch), TODAY)).toMatch(message);
        expect(() => planCycleBill(cycle(patch), 2190, TODAY)).toThrow(message);
        expect(() => planCycleWaiver(cycle(patch), TODAY)).toThrow(message);
    });
});

describe("planCycleBill", () => {
    it("a pagar: da conta do acordo para a categoria, no vencimento, com o valor informado", () => {
        expect(planCycleBill(cycle(), 3000, TODAY)).toEqual({
            type: "ACCRUAL", outOf: 40, into: 7, amount: 3000, description: "Luz", dueDate: "2026-12-10", competenceDate: "2026-12-10",
        });
    });

    it("a receber: no sentido contrário", () => {
        expect(planCycleBill(cycle({ direction: "CREDIT" }), 3000, TODAY)).toMatchObject({ outOf: 7, into: 40 });
    });

    it.each([["depois do fechamento", "2026-12-25", "2026-12-20"], ["antes do início", "2026-11-28", "2026-12-01"]])("vencimento %s: a competência fica dentro do ciclo", (_name, dueDate, competenceDate) => {
        expect(planCycleBill(cycle({ to: "2026-12-20", dueDate }), 2190, TODAY)).toMatchObject({ dueDate, competenceDate });
    });

    it("sem categoria, não registra", () => {
        expect(() => planCycleBill(cycle({ categoryId: null }), 2190, TODAY)).toThrow(/categoria/);
    });
});

describe("planCycleWaiver", () => {
    it("vale no início do ciclo, com o dia em que a pessoa dispensou, mesmo sem categoria", () => {
        expect(planCycleWaiver(cycle({ categoryId: null }), TODAY)).toEqual({
            balanceId: 40, description: "Não houve cobrança: Luz", dueDate: TODAY, competenceDate: "2026-12-01",
        });
        expect(planCycleWaiver(cycle({ direction: "CREDIT" }), TODAY).description).toBe("Não houve recebimento: Luz");
    });
});

describe("planWaiverUndo", () => {
    const { ref } = cycle();
    const live = (id: number, type: LiveEntry["type"], amount: number): LiveEntry => ({ id, type, competenceDate: "2026-12-01", movements: [{ balanceId: 40, amount }] });

    it("estorna a dispensa", () => {
        expect(planWaiverUndo(ref, [live(1, "ADJUSTMENT", 0)]).map(({ id }) => id)).toEqual([1]);
    });

    it.each<[string, LiveEntry[]]>([
        ["sem registro", []],
        ["com um ajuste de verdade", [live(1, "ADJUSTMENT", 100)]],
        ["com a dispensa e uma conta", [live(1, "ADJUSTMENT", 0), live(2, "ACCRUAL", -100)]],
    ])("recusa o ciclo %s", (_name, entries) => {
        expect(() => planWaiverUndo(ref, entries)).toThrow(/não está dispensado/);
    });
});
