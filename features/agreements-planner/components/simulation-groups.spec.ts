import { describe, expect, it } from "vitest";
import type {
    PlannerCycle,
    PlannerSimulationAccountBalance,
    PlannerSimulationCategory,
    PlannerSimulationStep,
} from "@/features/agreements-planner/types";
import { groupSimulation, walletEntries } from "./simulation-groups";

const option = (id: number, name: string) => ({ id, name, icon: null, color: null });
const RAFAEL = option(1, "Rafael");
const BEATRIZ = option(2, "Beatriz");
const EVENTS = option(10, "Eventos");
const FROM = "2026-12-01";

const ref = (id: number) => ({ type: "ONE_TIME" as const, id, from: FROM });

function step(id: number, amount: number, extra: Partial<PlannerCycle> = {}): PlannerSimulationStep {
    const cycle: PlannerCycle = {
        from: FROM,
        to: "2026-12-31",
        dueDate: "2026-12-31",
        title: `Acordo ${id}`,
        subtitle: null,
        agreement: { type: "ONE_TIME", target: option(id, `Acordo ${id}`) },
        isArchived: false,
        direction: "DEBIT",
        status: "PENDING",
        amount,
        paid: 0,
        transferred: null,
        remaining: amount,
        links: [],
        counterparty: null,
        category: null,
        card: null,
        hasEntries: true,
        ...extra,
    };
    return { cycle, amount, walletsAfter: 0 };
}

const payable = (id: number, party: typeof RAFAEL, amount: number): PlannerSimulationAccountBalance => ({
    type: "PAYABLE", target: option(id, `Acordo ${id}`), party, limit: null, before: -amount, change: amount, after: 0, cycles: [ref(id)],
});
const receivable = (id: number, party: typeof RAFAEL, amount: number): PlannerSimulationAccountBalance => ({
    type: "RECEIVABLE", target: option(id, `Acordo ${id}`), party, limit: null, before: amount, change: -amount, after: 0, cycles: [ref(id)],
});
const inEvents = (
    id: number,
    effect: PlannerSimulationCategory["effect"],
    amount: number,
    timing: PlannerSimulationCategory["timing"] = "NOW",
): PlannerSimulationCategory => ({ target: EVENTS, effect, timing, amount, cycles: [ref(id)] });

describe("groupSimulation", () => {
    it("repasse: a categoria aparece uma vez, com resultado zero e os dois lançamentos", () => {
        const { accounts, categories } = groupSimulation({
            openWithPeople: [],
            balances: [payable(1, RAFAEL, 24_000), receivable(2, BEATRIZ, 24_000)],
            categories: [inEvents(1, "EXPENSE", 24_000), inEvents(2, "RELIEF", 24_000)],
            steps: [
                step(1, 24_000, { counterparty: { party: RAFAEL, mode: "AUTO" } }),
                step(2, 24_000, { counterparty: { party: BEATRIZ, mode: "AUTO" }, direction: "CREDIT" }),
            ],
        });
        expect(accounts.map(({ target }) => target.name)).toEqual(["Rafael", "Beatriz"]);
        expect(categories).toHaveLength(1);
        expect(categories[0].result).toBe(0);
        expect(categories[0].entries).toMatchObject([
            { effect: "EXPENSE", amount: -24_000, isForecast: true },
            { effect: "RELIEF", amount: 24_000, isForecast: true },
        ]);
    });

    it("soma gasto e receita da categoria com sinal, e separa lançado de previsto", () => {
        const { categories } = groupSimulation({
            openWithPeople: [],
            balances: [],
            categories: [inEvents(1, "EXPENSE", 10_000), inEvents(2, "INCOME", 3_000)],
            steps: [step(1, 10_000), step(2, 3_000, { direction: "CREDIT", status: "OPEN" })],
        });
        expect(categories).toMatchObject([
            { result: -7_000, entries: [{ amount: -10_000, isForecast: false }, { amount: 3_000, isForecast: true }] },
        ]);
    });

    it("o que espera confirmação fica fora do resultado, e o lançamento fica marcado", () => {
        const { categories } = groupSimulation({
            openWithPeople: [],
            balances: [],
            categories: [inEvents(1, "EXPENSE", 1_000), inEvents(2, "EXPENSE", 500, "ON_RECEIPT")],
            steps: [step(1, 1_000), step(2, 500, { counterparty: { party: RAFAEL, mode: "MANUAL" } })],
        });
        expect(categories[0]).toMatchObject({ result: -1_000, onReceipt: -500 });
        expect(categories[0].entries.map(({ isOnReceipt }) => isOnReceipt)).toEqual([false, true]);
    });

    it("soma as cobranças da mesma pessoa no mesmo sentido", () => {
        const { accounts } = groupSimulation({
            openWithPeople: [],
            balances: [payable(1, RAFAEL, 1_000), payable(2, RAFAEL, 500)],
            categories: [],
            steps: [step(1, 1_000), step(2, 500)],
        });
        expect(accounts).toMatchObject([{ type: "PAYABLE", target: RAFAEL, before: -1_500, change: 1_500, after: 0 }]);
        expect(accounts[0].entries.map(({ step: { cycle } }) => cycle.title)).toEqual(["Acordo 1", "Acordo 2"]);
    });

    it("cartão: a fatura diminui a dívida, e o acordo pago nele aumenta", () => {
        const card = option(20, "Nubank");
        const { accounts } = groupSimulation({
            openWithPeople: [],
            balances: [{
                type: "CREDIT", target: card, party: null, limit: null, before: -5_000, change: 2_000, after: -3_000,
                cycles: [{ type: "CARD_INVOICE", id: 20, from: FROM }, ref(1)],
            }],
            categories: [],
            steps: [step(20, 3_000, { agreement: { type: "CARD_INVOICE", target: card } }), step(1, 1_000)],
        });
        expect(accounts[0].entries.map(({ change }) => change)).toEqual([3_000, -1_000]);
    });

    it("nunca compensa o que se deve com o que se tem a receber da mesma pessoa", () => {
        const { accounts } = groupSimulation({
            openWithPeople: [],
            balances: [payable(1, RAFAEL, 1_000), receivable(2, RAFAEL, 1_000)],
            categories: [],
            steps: [step(1, 1_000), step(2, 1_000, { direction: "CREDIT" })],
        });
        expect(accounts).toMatchObject([
            { type: "PAYABLE", before: -1_000 },
            { type: "RECEIVABLE", before: 1_000 },
        ]);
    });
});

describe("walletEntries", () => {
    it("mostra quanto cada ciclo muda na soma das carteiras, sem o que é pago no cartão", () => {
        const steps = [
            { ...step(1, 30_000), walletsAfter: 70_000 },
            { ...step(2, 5_000), walletsAfter: 70_000 },
            { ...step(3, 20_000, { direction: "CREDIT" }), walletsAfter: 90_000 },
        ];

        const entries = walletEntries({ wallets: { before: 100_000, change: -10_000, after: 90_000 }, steps });

        expect(entries.map((entry) => [entry.step.cycle.title, entry.change])).toEqual([
            ["Acordo 1", -30_000],
            ["Acordo 3", 20_000],
        ]);
    });
});
