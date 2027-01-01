import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { cycleAcceptsCard, invoiceFitsCycle, planCyclePayment, type CyclePayment, type CycleToPay } from "./plan-cycle-payment";

const TODAY = "2026-12-30";
const WALLET = { kind: "WALLET", id: 3 } as const;
const card = (from = "2026-12-26", to = "2027-01-25") => ({ kind: "CREDIT", id: 9, invoice: { from, to } }) as const;

/** Recorrência 40 de R$ 21,90 que vence em 10/12, categoria 7, sem lançamento. */
const cycle = (patch: Partial<CycleToPay> = {}): CycleToPay => ({
    ref: { type: "RECURRENCE", id: 40, from: "2026-12-01" },
    to: "2026-12-31",
    dueDate: "2026-12-10",
    description: "Streaming",
    direction: "DEBIT",
    hasEntries: false,
    remaining: 0,
    expected: 2190,
    categoryId: 7,
    competence: null,
    ...patch,
});
const recorded = (patch: Partial<CycleToPay> = {}) => cycle({ hasEntries: true, remaining: 2190, ...patch });
const pay = (patch: Partial<CyclePayment> = {}): CyclePayment => ({ total: 2190, amount: 2190, paidOn: TODAY, payer: WALLET, ...patch });
const entry = (type: string, outOf: number, into: number, dueDate: string, competenceDate: string, amount = 2190) => ({
    type, outOf, into, dueDate, competenceDate, amount, description: "Streaming",
});
const ref = (type: CycleToPay["ref"]["type"]) => ({ type, id: 40, from: "2026-12-01" });

describe("planCyclePayment: o que grava", () => {
    it.each(["RECURRENCE", "ONE_TIME"] as const)("%s a pagar, sem lançamento, na carteira", (type) => {
        expect(planCyclePayment(cycle({ ref: ref(type) }), pay(), TODAY)).toEqual([
            entry("ACCRUAL", 40, 7, "2026-12-10", "2026-12-10"),
            entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-10"),
        ]);
    });

    it.each(["RECURRENCE", "ONE_TIME"] as const)("%s a pagar, já lançado, na carteira", (type) => {
        expect(planCyclePayment(recorded({ ref: ref(type) }), pay(), TODAY)).toEqual([entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-10")]);
    });

    it("sem lançamento, no cartão", () => {
        expect(planCyclePayment(cycle(), pay({ paidOn: "2026-12-28", payer: card() }), TODAY)).toEqual([
            entry("ACCRUAL", 40, 7, "2026-12-10", "2026-12-10"),
            entry("TRANSFER", 9, 40, "2026-12-28", "2026-12-26"),
        ]);
    });

    it("já lançado, no cartão", () => {
        expect(planCyclePayment(recorded(), pay({ paidOn: "2026-12-28", payer: card() }), TODAY)).toEqual([
            entry("TRANSFER", 9, 40, "2026-12-28", "2026-12-26"),
        ]);
    });

    it("a receber, sem lançamento e já lançado: os sinais se invertem", () => {
        const settlement = entry("SETTLEMENT", 40, 3, "2026-12-30", "2026-12-10");
        expect(planCyclePayment(cycle({ direction: "CREDIT" }), pay(), TODAY)).toEqual([
            entry("ACCRUAL", 7, 40, "2026-12-10", "2026-12-10"),
            settlement,
        ]);
        expect(planCyclePayment(recorded({ direction: "CREDIT" }), pay(), TODAY)).toEqual([settlement]);
    });

    it("parte de uma parcela: competência na data dela", () => {
        const parcel = recorded({ ref: ref("INSTALLMENT"), remaining: 12000, competence: "2026-12-07" });
        expect(planCyclePayment(parcel, pay({ amount: 5000 }), TODAY)).toEqual([entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-07", 5000)]);
    });

    it("parcela sem lançamento: lança o valor inteiro dela, com o número, e baixa o que foi pago", () => {
        const parcel = cycle({ ref: ref("INSTALLMENT"), remaining: 12000, expected: 12000, competence: "2026-12-07", billDescription: "Streaming (3/10)" });
        expect(planCyclePayment(parcel, pay({ total: 999999, amount: 5000 }), TODAY)).toEqual([
            { ...entry("ACCRUAL", 40, 7, "2026-12-07", "2026-12-07", 12000), description: "Streaming (3/10)" },
            entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-07", 5000),
        ]);
    });

    it("fatura: o vencimento depois do fechamento é trazido para o último dia dela", () => {
        const invoice = recorded({ ref: { type: "CARD_INVOICE", id: 40, from: "2026-11-26" }, to: "2026-12-25", dueDate: "2027-01-02", remaining: 80000 });
        expect(planCyclePayment(invoice, pay({ amount: 80000 }), TODAY)).toEqual([entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-25", 80000)]);
    });

    it.each([
        ["conta de 3.000 paga em 2.000", 300000, 200000],
        ["conta que veio menor que o previsto", 1500, 1500],
    ])("sem lançamento, a conta grava o total e a baixa o que foi pago: %s", (_, total, amount) => {
        expect(planCyclePayment(cycle(), pay({ total, amount }), TODAY).map((entry) => [entry.type, entry.amount])).toEqual([
            ["ACCRUAL", total],
            ["SETTLEMENT", amount],
        ]);
    });

    it("a receber em parte: a conta também grava o total", () => {
        expect(planCyclePayment(cycle({ direction: "CREDIT" }), pay({ amount: 1000 }), TODAY).map(({ amount }) => amount)).toEqual([2190, 1000]);
    });

    it("já lançado, o total enviado é ignorado: vale o que falta", () => {
        expect(planCyclePayment(recorded(), pay({ total: 999999, amount: 1000 }), TODAY)).toEqual([
            entry("SETTLEMENT", 3, 40, "2026-12-30", "2026-12-10", 1000),
        ]);
        expect(() => planCyclePayment(recorded(), pay({ total: 999999, amount: 2191 }), TODAY)).toThrow(/que falta/);
    });

    it("no cartão, a competência é o dia comum mais próximo do dia da conta", () => {
        const competence = (from: string, to: string) =>
            planCyclePayment(cycle(), pay({ payer: card(from, to) }), TODAY).map(({ competenceDate }) => competenceDate);
        expect(competence("2026-11-26", "2026-12-25")).toEqual(["2026-12-10", "2026-12-10"]);
        // Fatura que fecha antes do vencimento: a conta acompanha, para nunca ficar depois da baixa.
        expect(competence("2026-11-06", "2026-12-05")).toEqual(["2026-12-05", "2026-12-05"]);
    });

    it("avulso no cartão: a competência segue a fatura, mesmo fora do ciclo", () => {
        const once = cycle({ ref: ref("ONE_TIME"), to: "2026-12-10" });
        expect(planCyclePayment(once, pay({ payer: card() }), TODAY)[1]).toMatchObject({ type: "TRANSFER", competenceDate: "2026-12-26" });
    });
});

describe("planCyclePayment: o que recusa", () => {
    it.each<[string, CycleToPay, CyclePayment, RegExp]>([
        ["data futura", cycle(), pay({ paidOn: "2026-12-31" }), /futura/],
        ["parcela sem lançamento e sem valor no contrato", cycle({ ref: ref("INSTALLMENT"), remaining: 0 }), pay(), /já foi pag/],
        ["parcela sem lançamento, acima do que falta", cycle({ ref: ref("INSTALLMENT"), remaining: 2190 }), pay({ amount: 2191 }), /que falta/],
        ["parcela sem lançamento e sem categoria", cycle({ ref: ref("INSTALLMENT"), remaining: 2190, categoryId: null }), pay(), /categoria/],
        ["fatura sem lançamento", cycle({ ref: ref("CARD_INVOICE") }), pay(), /nada lançado/],
        ["restante zero", recorded({ remaining: 0 }), pay(), /já foi pago/],
        ["restante zero, a receber", recorded({ remaining: 0, direction: "CREDIT" }), pay(), /já foi recebido/],
        ["valor maior que o restante", recorded(), pay({ amount: 2191 }), /maior/],
        ["valor maior que a conta", cycle(), pay({ amount: 2191 }), /valor da conta/],
        ["conta sem valor", cycle(), pay({ total: 0, amount: 0 }), /valor da conta/],
        ["nada pago", cycle(), pay({ amount: 0 }), /valor do pagamento/],
        ["cartão com valor parcial, sem lançamento", cycle(), pay({ amount: 1000, payer: card() }), /valor inteiro/],
        ["cartão em parcela", recorded({ ref: ref("INSTALLMENT") }), pay({ payer: card() }), /cartão só pode/],
        ["cartão em fatura", recorded({ ref: ref("CARD_INVOICE") }), pay({ payer: card() }), /cartão só pode/],
        ["cartão em ciclo a receber", cycle({ direction: "CREDIT" }), pay({ payer: card() }), /cartão só pode/],
        ["cartão com valor parcial", recorded(), pay({ amount: 1000, payer: card() }), /valor inteiro/],
        ["sem lançamento e sem categoria", cycle({ categoryId: null }), pay(), /categoria/],
        ["cartão sem fatura na data", cycle(), pay({ payer: { kind: "CREDIT", id: 9, invoice: null } }), /não tem fatura/],
        ["fatura sem dia em comum com o ciclo", cycle(), pay({ payer: card("2027-01-26", "2027-02-25") }), /dia em comum/],
    ])("%s", (_, target, payment, message) => {
        expect(() => planCyclePayment(target, payment, TODAY)).toThrow(DomainError);
        expect(() => planCyclePayment(target, payment, TODAY)).toThrow(message);
    });

    it("já lançado e sem categoria pode ser pago: a conta já está na categoria dela", () => {
        expect(planCyclePayment(recorded({ categoryId: null }), pay(), TODAY)).toHaveLength(1);
    });
});

describe("cycleAcceptsCard", () => {
    it.each([
        ["RECURRENCE", "DEBIT", true],
        ["ONE_TIME", "DEBIT", true],
        ["RECURRENCE", "CREDIT", false],
        ["ONE_TIME", "CREDIT", false],
        ["INSTALLMENT", "DEBIT", false],
        ["CARD_INVOICE", "DEBIT", false],
    ] as const)("%s %s: %s", (type, direction, expected) => {
        expect(cycleAcceptsCard({ ref: ref(type), direction })).toBe(expected);
    });
});

describe("invoiceFitsCycle", () => {
    const march = { from: "2027-03-01", to: "2027-03-31" };
    it.each([
        ["nenhum dia em comum", march, { from: "2026-12-26", to: "2027-01-25" }, false],
        ["um dia em comum", march, { from: "2027-02-02", to: "2027-03-01" }, true],
        ["o acordo avulso cabe em qualquer uma", null, { from: "2026-12-26", to: "2027-01-25" }, true],
    ])("%s", (_, period, invoice, fits) => {
        expect(invoiceFitsCycle(period, invoice)).toBe(fits);
    });
});
