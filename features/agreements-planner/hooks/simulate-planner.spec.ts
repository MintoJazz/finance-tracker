import { describe, expect, it } from "vitest";
import type { PlannerBaseline, PlannerCycle } from "../types";
import { option, plannerCycle } from "../use-cases/planner-fixtures";
import { simulatePlanner } from "./simulate-planner";

const BRUNO = option(2, "Bruno");
const NUBANK = option(20, "Nubank");

const simulate = (cycles: PlannerCycle[], balances: Record<number, number> = {}, limits: Record<number, number> = {}) =>
    simulatePlanner(cycles, {
        wallets: 1000,
        accounts: Object.entries(balances).map(([id, balance]) => ({ id: Number(id), balance, limit: limits[Number(id)] ?? null })),
        openWithPeople: [
            { partyId: BRUNO.id, type: "PAYABLE", open: 1000 },
            { partyId: 5, type: "PAYABLE", open: 300 },
        ],
    } satisfies PlannerBaseline);

describe("simulatePlanner", () => {
    it("sem ciclos, mantém a soma das carteiras", () => {
        expect(simulate([])).toEqual({
            toPay: 0, toReceive: 0, steps: [], balances: [], openWithPeople: [], categories: [],
            wallets: { before: 1000, change: 0, after: 1000 },
        });
    });

    it("usa o restante e o esperado do não registrado, e ignora os concluídos e os sem valor", () => {
        const sim = simulate([
            plannerCycle(1, 1000, { status: "PARTIAL", remaining: 600 }),
            plannerCycle(2, 700, { status: "UNRECORDED", remaining: 0 }),
            plannerCycle(3, 50, { direction: "CREDIT" }),
            plannerCycle(4, 90, { status: "PAID" }),
            plannerCycle(5, 90, { status: "TRANSFERRED" }),
            plannerCycle(6, 0, { amount: null, status: "OPEN" }),
        ]);
        expect(sim.steps.map(({ amount, walletsAfter }) => [amount, walletsAfter])).toEqual([[600, 400], [700, -300], [50, -250]]);
        expect(sim).toMatchObject({ toPay: 1300, toReceive: 50, wallets: { before: 1000, change: -1250, after: -250 }, balances: [] });
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", amount: 1300 }, { effect: "INCOME", amount: 50 }]);
    });

    it("cartão: a fatura diminui a dívida, e o acordo pago nele a aumenta sem mexer na carteira", () => {
        const invoice = { type: "CARD_INVOICE" as const, target: NUBANK };
        const sim = simulate(
            [plannerCycle(20, 300, { agreement: invoice, category: null }), plannerCycle(1, 100, { card: NUBANK })],
            { 20: -900 },
        );
        expect(sim.wallets.change).toBe(-300);
        expect(sim.toPay).toBe(400);
        expect(sim.balances).toEqual([
            {
                type: "CREDIT", target: NUBANK, party: null, limit: null, before: -900, change: 200, after: -700,
                cycles: [{ type: "ONE_TIME", id: 1, from: "2026-12-01" }, { type: "CARD_INVOICE", id: 20, from: "2026-12-01" }],
            },
        ]);
        // As compras da fatura já contaram nas categorias; o acordo, não.
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", timing: "NOW", amount: 100 }]);
    });

    describe("limite do cartão", () => {
        const invoice = (amount: number) =>
            plannerCycle(20, amount, { agreement: { type: "CARD_INVOICE", target: NUBANK }, category: null });
        const purchase = (amount: number) => plannerCycle(1, amount, { card: NUBANK });
        const limitOf = (cycles: PlannerCycle[], balance: number, limit = 1000) =>
            simulate(cycles, { 20: balance }, { 20: limit }).balances[0].limit;

        it("a fatura libera", () => {
            expect(limitOf([invoice(300)], -900)).toEqual({
                before: { available: 100, exceeded: 0 }, change: 300, after: { available: 400, exceeded: 0 },
            });
        });

        it("a compra usa", () => {
            expect(limitOf([purchase(50)], -900)).toMatchObject({ change: -50, after: { available: 50 } });
        });

        it("os dois juntos somam", () => {
            expect(limitOf([invoice(300), purchase(50)], -900)).toMatchObject({ change: 250, after: { available: 350 } });
        });

        it("acima do limite, o disponível fica em zero e o excesso aparece", () => {
            expect(limitOf([purchase(150)], -900)).toEqual({
                before: { available: 100, exceeded: 0 }, change: -150, after: { available: 0, exceeded: 50 },
            });
        });

        it("pagar mais que a dívida não aumenta o limite", () => {
            expect(limitOf([invoice(300)], -200)).toMatchObject({ change: 200, after: { available: 1000 } });
        });

        it("sem limite cadastrado ou com o cartão arquivado, não há limite", () => {
            expect(limitOf([invoice(300)], -900, 0)).toBeNull();
            expect(simulate([invoice(300)], { 20: -900 }).balances[0].limit).toBeNull();
        });
    });

    it("com outra pessoa: a pagar espera a confirmação, e a receber alivia a categoria", () => {
        const sim = simulate(
            [
                plannerCycle(1, 700, { counterparty: { party: BRUNO, mode: "MANUAL" } }),
                plannerCycle(2, 200, { counterparty: { party: BRUNO, mode: "AUTO" } }),
                plannerCycle(3, 400, { direction: "CREDIT", counterparty: { party: BRUNO, mode: "MANUAL" } }),
            ],
            { 1: -700, 2: -200, 3: 400 },
        );
        // Uma linha por pessoa e sentido, mesmo com várias cobranças, e só de quem aparece na simulação.
        expect(sim.openWithPeople).toEqual([{ partyId: BRUNO.id, type: "PAYABLE", open: 1000 }]);
        expect(sim.balances.map(({ type, party, before, after }) => [type, party?.name, before, after])).toEqual([
            ["PAYABLE", "Bruno", -700, 0],
            ["PAYABLE", "Bruno", -200, 0],
            ["RECEIVABLE", "Bruno", 400, 0],
        ]);
        expect(sim.categories.map(({ effect, timing, amount }) => [effect, timing, amount])).toEqual([
            ["EXPENSE", "ON_RECEIPT", 700],
            ["EXPENSE", "NOW", 200],
            ["RELIEF", "NOW", 400],
        ]);
    });

    it("junta as linhas da mesma categoria, na ordem em que aparecem", () => {
        const other = { category: option(91, "Lazer") };
        const sim = simulate([
            plannerCycle(1, 1),
            plannerCycle(2, 1, other),
            plannerCycle(3, 1, { direction: "CREDIT" }),
            plannerCycle(4, 1, { category: null }),
        ]);
        expect(sim.categories.map(({ target, effect }) => [target?.name, effect])).toEqual([
            ["Moradia", "EXPENSE"],
            ["Moradia", "INCOME"],
            ["Lazer", "EXPENSE"],
            [undefined, "EXPENSE"],
        ]);
    });

    it("os passos seguem o vencimento, qualquer que seja a ordem da escolha", () => {
        const sim = simulate([plannerCycle(1, 300, { dueDate: "2026-12-20" }), plannerCycle(2, 100, { dueDate: "2027-01-05" }), plannerCycle(3, 50, { dueDate: "2026-12-05" })]);
        expect(sim.steps.map(({ cycle, walletsAfter }) => [cycle.agreement.target.id, walletsAfter])).toEqual([[3, 950], [1, 650], [2, 550]]);
    });
});
