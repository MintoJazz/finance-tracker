import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CycleListItemSchema } from "@/domain/cycles/models/cycle-list-item.schema";
import { RecurrenceSummarySchema } from "@/domain/recurrences/models/recurrence.schema";
import type { Result } from "@/types/result.types";
import {
    getPlannerSimulation,
    getPlannerTotals,
    listPlannerCycles,
    listPlannerRecurrences,
    setRecurrenceActive,
} from "./mocks";
import { PlannerFiltersSchema, PlannerPeriodSchema } from "./schemas/planner-search-params.schema";
import type { PlannerCycle } from "./types";

const session = { partyId: 1, contextId: 1 };
const unwrap = <T,>(result: Result<T>): T => {
    if (!result.success) throw new Error(result.error);
    return result.data;
};
const list = async (params: Record<string, string> = {}) =>
    unwrap(await listPlannerCycles(session, PlannerFiltersSchema.parse(params)));
const totals = async (params: Record<string, string> = {}) =>
    unwrap(await getPlannerTotals(session, PlannerPeriodSchema.parse(params)));
// Do primeiro ao último mês com ciclos no mock.
const all = async () => (await Promise.all([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7].map((o) => list({ offset: `${o}` })))).flatMap((r) => r.cycles);
const refOf = ({ agreement, from }: PlannerCycle) => ({ type: agreement.type, id: agreement.target.id, from });

// Início, meio, fim de mês e ano bissexto: as situações não podem depender do dia.
describe.each(["2026-12-28", "2027-01-01", "2027-03-31", "2028-02-29"])("mock do planner em %s", (today) => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ["Date"] });
        vi.setSystemTime(new Date(`${today}T12:00:00`));
    });
    afterEach(() => vi.useRealTimers());

    it("cobre todos os tipos e situações, no formato canônico e com identidade única", async () => {
        const cycles = await all();
        cycles.forEach((cycle) => CycleListItemSchema.parse(cycle));
        expect(new Set(cycles.map(({ status }) => status))).toEqual(
            new Set(["PROJECTED", "OPEN", "PENDING", "PARTIAL", "OVERDUE", "PAID", "TRANSFERRED", "UNRECORDED", "WAIVED"]),
        );
        expect(new Set(cycles.map(({ agreement }) => agreement.type)).size).toBe(4);
        expect(new Set(cycles.map((cycle) => JSON.stringify(refOf(cycle)))).size).toBe(cycles.length);
        expect(cycles.some(({ agreement }) => agreement.target.name.length === 100)).toBe(true);
    });

    it("recorrência desligada só mostra ciclo com lançamento", async () => {
        const streaming = (await all()).filter(({ agreement }) => agreement.target.id === 104);
        expect(streaming.map(({ status }) => status)).toEqual(["OVERDUE"]);
    });

    it("totais seguem o restante e o pago, com o não registrado à parte", async () => {
        const { cycles } = await list();
        const total = await totals();
        const debits = cycles.filter(({ direction }) => direction === "DEBIT");
        expect(total.toPay).toBe(debits.reduce((sum, { remaining }) => sum + remaining, 0));
        expect(total.paid).toBe(debits.reduce((sum, { paid }) => sum + (paid ?? 0), 0));
        expect(total.unrecorded.count).toBe(cycles.filter(({ status }) => status === "UNRECORDED").length);
        cycles.filter(({ status }) => status === "UNRECORDED").forEach(({ remaining }) => expect(remaining).toBe(0));
    });

    it("o total é o do período, com ou sem filtros", async () => {
        const { cycles, unfilteredTotal } = await list();
        const filtered = await list({ direction: "DEBIT", group: "DONE" });
        expect(unfilteredTotal).toBe(cycles.length);
        expect(filtered.cycles.length).toBeLessThan(unfilteredTotal);
        expect(filtered.unfilteredTotal).toBe(unfilteredTotal);
    });

    it("período sem ciclos e busca sem resultado são sucesso vazio", async () => {
        expect((await list({ offset: "24" })).cycles).toEqual([]);
        expect((await totals({ offset: "24" })).toPay).toBe(0);
        expect((await list({ q: "inexistente" })).cycles).toEqual([]);
    });

    it("simula o restante e o esperado, ignora concluídos e desconhecidos e fecha com as contas", async () => {
        const cycles = await all();
        const sim = unwrap(
            await getPlannerSimulation(session, {
                cycles: [...cycles.map(refOf), refOf(cycles[0]), { type: "ONE_TIME", id: 9999, from: today }],
            }),
        );
        const amountOf = (id: number, status: string) =>
            sim.steps.find(({ cycle }) => cycle.agreement.target.id === id && cycle.status === status)?.amount;

        expect(amountOf(101, "OVERDUE")).toBe(100_000);
        expect(amountOf(109, "UNRECORDED")).toBe(30_000);
        expect(sim.steps.some(({ cycle }) => ["PAID", "WAIVED", "TRANSFERRED"].includes(cycle.status))).toBe(false);
        const inCategories = (...effects: string[]) =>
            sim.categories.filter(({ effect }) => effects.includes(effect)).reduce((s, { amount }) => s + amount, 0);
        const cards = sim.balances.filter(({ type }) => type === "CREDIT");
        const inCards = cards.reduce((s, { change }) => s + change, 0);
        expect(inCategories("EXPENSE") + inCards).toBe(sim.toPay);
        expect(inCategories("INCOME", "RELIEF")).toBe(sim.toReceive);
        expect(cards.map(({ target }) => target.name).sort()).toEqual(["Inter", "Nubank"]);
        // Conta a pagar comum não tem linha: as demais são sempre de cobrança.
        sim.balances.forEach(({ type, party }) => expect(party === null).toBe(type === "CREDIT"));
        const targets = sim.categories.map(({ target }) => target?.id);
        expect(targets.filter((id, i) => id !== targets[i - 1])).toHaveLength(new Set(targets).size);
        expect(sim.categories.some(({ target }) => target === null)).toBe(true);
        expect(sim.wallets.change).toBe(sim.toReceive - sim.toPay);
        expect(sim.steps.at(-1)?.walletsAfter).toBe(sim.wallets.after);
        [sim.wallets, ...sim.balances].forEach(({ before, change, after }) => expect(after).toBe(before + change));
        expect(sim.steps.some(({ walletsAfter }) => walletsAfter < 0)).toBe(true);
    });

    it.each([401, 402])("soma as faturas do cartão %i numa linha, e a dívida dele cobre todas", async (id) => {
        const invoices = (await all()).filter(
            ({ agreement, remaining }) =>
                agreement.type === "CARD_INVOICE" && agreement.target.id === id && remaining > 0,
        );
        const total = invoices.reduce((s, { remaining }) => s + remaining, 0);
        const sim = unwrap(await getPlannerSimulation(session, { cycles: invoices.map(refOf) }));

        expect(invoices.length).toBeGreaterThan(1);
        expect(sim.balances).toHaveLength(1);
        expect(sim.balances[0]).toMatchObject({ change: total, cycles: invoices.map(refOf) });
        expect(sim.balances[0].before).toBeLessThan(0);
        expect(sim.balances[0].after).toBe(sim.balances[0].before + total);
        expect(sim.balances[0].after).toBeLessThanOrEqual(0);
        expect(sim.categories).toEqual([]);
    });

    const simulateClaims = async (...ids: number[]) => {
        // As cobranças vencem no mês em que o planner abre.
        const cycles = (await list()).cycles.filter(({ agreement }) => ids.includes(agreement.target.id));
        expect(cycles).toHaveLength(ids.length);
        cycles.forEach(({ agreement, claim, status }) => {
            expect(agreement.type).toBe("ONE_TIME");
            expect(status).toBe("PENDING");
            expect(claim).not.toBeNull();
        });
        return unwrap(await getPlannerSimulation(session, { cycles: cycles.map(refOf) }));
    };

    it("cobrança a pagar com confirmação: a dívida zera, e o gasto espera o credor", async () => {
        const sim = await simulateClaims(311);
        expect(sim.wallets.change).toBe(-9_000);
        expect(sim.balances).toMatchObject([
            { type: "PAYABLE", party: { name: "Marina" }, before: -9_000, change: 9_000, after: 0 },
        ]);
        expect(sim.categories).toMatchObject([{ effect: "EXPENSE", timing: "ON_RECEIPT", amount: 9_000 }]);
    });

    it("cobrança a receber: zera a conta e alivia a categoria de origem", async () => {
        const sim = await simulateClaims(312);
        expect(sim.wallets.change).toBe(6_400);
        expect(sim.balances).toMatchObject([
            { type: "RECEIVABLE", party: { name: "Tiago" }, before: 6_400, change: -6_400, after: 0 },
        ]);
        expect(sim.categories).toMatchObject([{ target: { name: "Mercado" }, effect: "RELIEF", timing: "NOW", amount: 6_400 }]);
    });

    it("repasse: carteiras e categoria de passagem ficam com resultado zero", async () => {
        const sim = await simulateClaims(313, 314);
        expect(sim.wallets.change).toBe(0);
        expect(sim.balances.map(({ type, party, after }) => [type, party?.name, after])).toEqual([
            ["PAYABLE", "Rafael", 0],
            ["RECEIVABLE", "Beatriz", 0],
        ]);
        expect(sim.categories).toMatchObject([
            { target: { name: "Eventos" }, effect: "EXPENSE", timing: "NOW", amount: 24_000 },
            { target: { name: "Eventos" }, effect: "RELIEF", timing: "NOW", amount: 24_000 },
        ]);
    });

    it("simulação sem ciclos mantém a soma das carteiras", async () => {
        const sim = unwrap(await getPlannerSimulation(session, { cycles: [] }));
        expect(sim).toMatchObject({ toPay: 0, toReceive: 0, steps: [], balances: [], categories: [] });
        expect(sim.wallets.before).toBeGreaterThan(0);
        expect(sim.wallets).toEqual({ before: sim.wallets.before, change: 0, after: sim.wallets.before });
    });

    it("recorrências: desligada e futura têm interruptores diferentes", async () => {
        const recurrences = unwrap(await listPlannerRecurrences(session));
        recurrences.forEach(({ recurrence }) => RecurrenceSummarySchema.parse(recurrence));
        const find = (id: number) => recurrences.find(({ recurrence }) => recurrence.id === id);
        expect(find(104)).toMatchObject({ isEnabled: false, recurrence: { isActive: false } });
        expect(find(107)).toMatchObject({ isEnabled: true, recurrence: { isActive: false } });
        expect(recurrences.filter(({ isEnabled }) => isEnabled)).toHaveLength(recurrences.length - 1);
    });
});

describe("filtros e falhas", () => {
    it("filtra por tipo, direção, grupo e categoria", async () => {
        const params = { from: "2026-01-01", to: "2026-12-31" };
        vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-08-15T12:00:00") });
        const invoices = (await list({ ...params, type: "CARD_INVOICE" })).cycles;
        expect(invoices[0]).toMatchObject({ title: "Nubank", subtitle: "Fatura de junho" });
        expect((await list({ ...params, q: "moradia", direction: "CREDIT" })).cycles.every(({ agreement }) => agreement.target.id === 109)).toBe(true);
        expect((await list({ ...params, group: "ATTENTION" })).cycles.every(({ status }) => ["OVERDUE", "UNRECORDED"].includes(status))).toBe(true);
        expect((await list({ q: "notebook" })).cycles[0].title).toBe("Notebook · 3 de 8");
        vi.useRealTimers();
    });

    it("período incompleto, invertido ou longo demais abre o mês atual", () => {
        const month = { offset: 0, from: undefined, to: undefined };
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-02-01", to: "2026-01-01" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01", to: "2027-01-02" })).toEqual(month);
        expect(PlannerPeriodSchema.parse({ from: "2026-01-01", to: "2027-01-01" }).to).toBe("2027-01-01");
        expect(PlannerFiltersSchema.parse({ offset: "x", type: "y", group: "z", q: " " })).toEqual({ offset: 0 });
    });

    it("ligar recorrência inexistente ou arquivada falha", async () => {
        expect(await setRecurrenceActive(session, { id: 9999, isActive: true })).toEqual({ success: false, error: "Recorrência não encontrada." });
        expect(await setRecurrenceActive(session, { id: 199, isActive: true })).toEqual({ success: false, error: "Não é possível alterar uma recorrência arquivada." });
    });

    it("desligar tira da lista, dos totais e da simulação os ciclos sem lançamento, e ligar os devolve", async () => {
        const ofGym = (cycles: PlannerCycle[]) => cycles.filter(({ agreement }) => agreement.target.id === 108);
        const before = ofGym(await all());
        const recorded = before.filter(({ status }) => status === "PAID");
        const chosen = before.filter(({ status }) => status !== "PAID").map(refOf);

        try {
            expect(await setRecurrenceActive(session, { id: 108, isActive: false })).toMatchObject({ success: true, data: { id: 108, isActive: false } });
            expect(ofGym(await all())).toEqual(recorded);
            expect(unwrap(await getPlannerSimulation(session, { cycles: chosen })).steps).toEqual([]);
            const recurrences = unwrap(await listPlannerRecurrences(session));
            expect(recurrences.find(({ recurrence }) => recurrence.id === 108)?.isEnabled).toBe(false);
        } finally {
            await setRecurrenceActive(session, { id: 108, isActive: true });
        }
        expect(ofGym(await all())).toEqual(before);
    });
});
