import { describe, expect, it, vi } from "vitest";
import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { makeGetPlannerSimulation } from "./get-planner-simulation.use-case";
import type { LoadedPlannerCycle } from "./load-planner-cycles";
import { loadedCycle, option } from "./planner-fixtures";

const session = { partyId: 5, contextId: 100 };
const BRUNO = option(2, "Bruno");
const NUBANK = option(20, "Nubank");
const wallet = (id: number, amount: number): WalletSummary => ({ ...option(id, "Conta"), amount, lastActivityAt: null, isArchived: false });

const card = (target: typeof NUBANK, limit: number): CardSummary => ({
    ...target, limit, usedLimit: 0, availableLimit: limit, closingDay: 1, dueDay: 10, lastActivityAt: null, isArchived: false,
});

async function simulate(cycles: LoadedPlannerCycle[], balances: Record<number, number> = {}, cards: CardSummary[] = []) {
    const run = makeGetPlannerSimulation({
        findSpaceAccess: async () => ({ canViewBalances: true }),
        loadPlannerCycles: async () => cycles,
        listActiveWallets: async () => [wallet(1, 1500), wallet(2, -500)],
        listActiveCards: async () => cards,
        sumByBalance: async (ids) => new Map(ids.map((id) => [id, balances[id] ?? 0])),
        loadOpenWithPeople: async (_, partyIds) => partyIds.map((partyId) => ({ partyId, type: "PAYABLE", open: 1000 })),
    });
    const result = await run(session, { cycles: [] });
    if (!result.success) throw new Error(result.error);
    return result.data;
}

describe("makeGetPlannerSimulation", () => {
    it("sem ciclos, mantém a soma das carteiras", async () => {
        expect(await simulate([])).toEqual({
            toPay: 0, toReceive: 0, steps: [], balances: [], openWithPeople: [], categories: [],
            wallets: { before: 1000, change: 0, after: 1000 },
        });
    });

    it("usa o restante e o esperado do não registrado, e ignora os concluídos", async () => {
        const sim = await simulate([
            loadedCycle(1, 1000, { status: "PARTIAL", remaining: 600 }),
            loadedCycle(2, 700, { status: "UNRECORDED", remaining: 0 }),
            loadedCycle(3, 50, { direction: "CREDIT" }),
            loadedCycle(4, 90, { status: "PAID" }),
            loadedCycle(5, 90, { status: "TRANSFERRED" }),
        ]);
        expect(sim.steps.map(({ amount, walletsAfter }) => [amount, walletsAfter])).toEqual([[600, 400], [700, -300], [50, -250]]);
        expect(sim).toMatchObject({ toPay: 1300, toReceive: 50, wallets: { before: 1000, change: -1250, after: -250 }, balances: [] });
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", amount: 1300 }, { effect: "INCOME", amount: 50 }]);
    });

    it("cartão: a fatura diminui a dívida, e o acordo pago nele a aumenta sem mexer na carteira", async () => {
        const invoice = { type: "CARD_INVOICE" as const, target: NUBANK };
        const sim = await simulate(
            [loadedCycle(20, 300, { agreement: invoice }, { category: null }), loadedCycle(1, 100, {}, { card: NUBANK })],
            { 20: -900 },
        );
        expect(sim.wallets.change).toBe(-300);
        expect(sim.toPay).toBe(400);
        expect(sim.balances).toEqual([
            {
                type: "CREDIT", target: NUBANK, party: null, limit: null, before: -900, change: 200, after: -700,
                cycles: [{ type: "CARD_INVOICE", id: 20, from: "2026-12-01" }, { type: "ONE_TIME", id: 1, from: "2026-12-01" }],
            },
        ]);
        // As compras da fatura já contaram nas categorias; o acordo, não.
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", timing: "NOW", amount: 100 }]);
    });

    describe("limite do cartão", () => {
        const invoice = (amount: number) =>
            loadedCycle(20, amount, { agreement: { type: "CARD_INVOICE", target: NUBANK } }, { category: null });
        const purchase = (amount: number) => loadedCycle(1, amount, {}, { card: NUBANK });
        const limitOf = async (cycles: LoadedPlannerCycle[], balance: number, limit = 1000) =>
            (await simulate(cycles, { 20: balance }, [card(NUBANK, limit)])).balances[0].limit;

        it("a fatura libera", async () => {
            expect(await limitOf([invoice(300)], -900)).toEqual({
                before: { available: 100, exceeded: 0 }, change: 300, after: { available: 400, exceeded: 0 },
            });
        });

        it("a compra usa", async () => {
            expect(await limitOf([purchase(50)], -900)).toMatchObject({ change: -50, after: { available: 50 } });
        });

        it("os dois juntos somam", async () => {
            expect(await limitOf([invoice(300), purchase(50)], -900)).toMatchObject({ change: 250, after: { available: 350 } });
        });

        it("acima do limite, o disponível fica em zero e o excesso aparece", async () => {
            expect(await limitOf([purchase(150)], -900)).toEqual({
                before: { available: 100, exceeded: 0 }, change: -150, after: { available: 0, exceeded: 50 },
            });
        });

        it("pagar mais que a dívida não aumenta o limite", async () => {
            expect(await limitOf([invoice(300)], -200)).toMatchObject({ change: 200, after: { available: 1000 } });
        });

        it("sem limite cadastrado ou com o cartão arquivado, não há limite", async () => {
            expect(await limitOf([invoice(300)], -900, 0)).toBeNull();
            expect((await simulate([invoice(300)], { 20: -900 })).balances[0].limit).toBeNull();
        });
    });

    it("com outra pessoa: a pagar espera a confirmação, e a receber alivia a categoria", async () => {
        const sim = await simulate(
            [
                loadedCycle(1, 700, { counterparty: { party: BRUNO, mode: "MANUAL" } }),
                loadedCycle(2, 200, { counterparty: { party: BRUNO, mode: "AUTO" } }),
                loadedCycle(3, 400, { direction: "CREDIT", counterparty: { party: BRUNO, mode: "MANUAL" } }),
            ],
            { 1: -700, 2: -200, 3: 400 },
        );
        // Uma busca por pessoa, mesmo com várias cobranças.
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

    it("junta as linhas da mesma categoria, na ordem em que aparecem", async () => {
        const other = { category: option(91, "Lazer") };
        const sim = await simulate([
            loadedCycle(1, 1),
            loadedCycle(2, 1, {}, other),
            loadedCycle(3, 1, { direction: "CREDIT" }),
            loadedCycle(4, 1, {}, { category: null }),
        ]);
        expect(sim.categories.map(({ target, effect }) => [target?.name, effect])).toEqual([
            ["Moradia", "EXPENSE"],
            ["Moradia", "INCOME"],
            ["Lazer", "EXPENSE"],
            [undefined, "EXPENSE"],
        ]);
    });

    it("sem permissão, nega e não busca", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const loadPlannerCycles = vi.fn();
        const run = makeGetPlannerSimulation({
            findSpaceAccess: async () => null, loadPlannerCycles,
            listActiveWallets: vi.fn(), listActiveCards: vi.fn(), sumByBalance: vi.fn(), loadOpenWithPeople: vi.fn(),
        });
        expect((await run(session, { cycles: [] })).success).toBe(false);
        expect(loadPlannerCycles).not.toHaveBeenCalled();
    });
});
