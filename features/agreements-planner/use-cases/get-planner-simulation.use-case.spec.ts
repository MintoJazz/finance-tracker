import { describe, expect, it, vi } from "vitest";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { makeGetPlannerSimulation } from "./get-planner-simulation.use-case";
import type { LoadedPlannerCycle } from "./load-planner-cycles";
import { loadedCycle, option } from "./planner-fixtures";

const session = { partyId: 5, contextId: 100 };
const BRUNO = option(2, "Bruno");
const NUBANK = option(20, "Nubank");
const wallet = (id: number, amount: number): WalletSummary => ({ ...option(id, "Conta"), amount, lastActivityAt: null, isArchived: false });

async function simulate(cycles: LoadedPlannerCycle[], balances: Record<number, number> = {}) {
    const run = makeGetPlannerSimulation({
        findSpaceAccess: async () => ({ canViewBalances: true }),
        loadPlannerCycles: async () => cycles,
        listActiveWallets: async () => [wallet(1, 1500), wallet(2, -500)],
        sumByBalance: async (ids) => new Map(ids.map((id) => [id, balances[id] ?? 0])),
    });
    const result = await run(session, { cycles: [] });
    if (!result.success) throw new Error(result.error);
    return result.data;
}

describe("makeGetPlannerSimulation", () => {
    it("sem ciclos, mantém a soma das carteiras", async () => {
        expect(await simulate([])).toEqual({
            toPay: 0, toReceive: 0, steps: [], balances: [], categories: [],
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
                type: "CREDIT", target: NUBANK, party: null, before: -900, change: 200, after: -700,
                cycles: [{ type: "CARD_INVOICE", id: 20, from: "2026-12-01" }, { type: "ONE_TIME", id: 1, from: "2026-12-01" }],
            },
        ]);
        // As compras da fatura já contaram nas categorias; o acordo, não.
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", timing: "NOW", amount: 100 }]);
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
            findSpaceAccess: async () => null, loadPlannerCycles, listActiveWallets: vi.fn(), sumByBalance: vi.fn(),
        });
        expect((await run(session, { cycles: [] })).success).toBe(false);
        expect(loadPlannerCycles).not.toHaveBeenCalled();
    });
});
