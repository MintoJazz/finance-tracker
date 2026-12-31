import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AggregateCyclesParams, AggregatedCycleRow, CycleRuleRecord } from "@/domain/cycles/core/cycle.types";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrenceCycleFilters } from "../schemas/recurrence-profile-search-params.schema";
import { makeGetRecurrenceCycles } from "./get-recurrence-cycles.use-case";
const session = { partyId: 5, contextId: 100 };
type Access = "ok" | "no-permission" | "not-member";
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";

const findSpaceAccess = (access: Access = "ok") => async () =>
    access === "not-member" ? null : { canViewBalances: access === "ok", canManageBalances: access === "ok" };

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

const recurrence: RecurrenceDetails = {
    id: 42,
    name: "Internet Fibra",
    direction: "DEBIT",
    frequency: "MONTHLY",
    interval: 1,
    dueDay: 12,
    dueMonth: null,
    currentAmount: 12990,
    nextDueDate: "2026-12-12",
    startsAt: "2026-01-01",
    endsAt: null,
    isActive: true,
    isOverdue: false,
    isArchived: false,
    status: "ACTIVE",
    category: null,
    paymentMethod: null,
    icon: "wifi",
    color: "#3b82f6",
};

const rule: CycleRuleRecord = {
    id: 1,
    agreementId: 42,
    dueDay: 12,
    dueMonth: null,
    closingDay: null,
    closingMonth: null,
    effectiveFrom: new Date("2026-01-01"),
};

const aggregated: AggregatedCycleRow = {
    from: new Date("2026-01-01T00:00:00Z"),
    to: new Date("2026-01-31T00:00:00Z"),
    dueDate: new Date("2026-01-12T00:00:00Z"),
    closingDate: null,
    label: "Janeiro 2026",
    ruleId: 1,
    movementsCount: 1,
    isConsolidated: true,
    recognizedAmount: 12990,
    paidAmount: 12990,
    transferredAmount: 0,
    remainingAmount: 0,
    totalAmount: 12990, expectedAmount: 0,
    settlementDate: null,
    hasReceipt: false,
    isOverdue: false,
    status: "PAID",
};

function setup({
    access = "ok" as Access,
    stored = recurrence as RecurrenceDetails | null,
    rules = [rule],
    fails = false,
} = {}) {
    const aggregations: AggregateCyclesParams[] = [];
    const get = makeGetRecurrenceCycles({
        findSpaceAccess: findSpaceAccess(access),
        findRecurrenceById: async () => stored,
        findCycleRulesInWindow: async () => rules,
        aggregateCycles: async (params) => {
            if (fails) throw new Error("detalhe interno do banco");
            aggregations.push(params);
            return [aggregated];
        },
        now: () => new Date("2026-06-15T12:00:00"),
    });
    return { aggregations, run: (filters: Partial<RecurrenceCycleFilters> = {}) => get(session, 42, filters) };
}

describe("getRecurrenceCycles", () => {
    it("pede as janelas do horizonte com o tipo da conta e o filtro de situação", async () => {
        const { aggregations, run } = setup();
        await run({ status: "PAID" });

        expect(aggregations).toHaveLength(1);
        expect(aggregations[0]).toMatchObject({
            balanceId: 42,
            contextId: 100,
            balanceType: "PAYABLE",
            statuses: ["PAID", "SETTLED"],
            // A lista não mostra ciclo vencido sem lançamento.
            includeUnrecorded: false,
            includeProjected: true,
        });
        expect(aggregations[0].windows.length).toBeGreaterThan(0);
    });

    it("conta a receber e projeção desligada chegam à agregação", async () => {
        const { aggregations, run } = setup({ stored: { ...recurrence, direction: "CREDIT" } });
        expect(await run({ includeProjected: false })).toMatchObject({ data: { cycles: [{ direction: "CREDIT" }] } });
        expect(aggregations[0]).toMatchObject({ balanceType: "RECEIVABLE", includeProjected: false, statuses: undefined });
    });

    it("devolve horizonte e ciclos no contrato da lista", async () => {
        const result = await setup().run();
        expect(result).toMatchObject({
            success: true,
            data: { horizon: { label: "2026" }, cycles: [{ dueDate: "2026-01-12", status: "PAID" }] },
        });
    });

    it("sem regra devolve lista vazia", async () => {
        const { aggregations, run } = setup({ rules: [] });
        expect(await run()).toMatchObject({ success: true, data: { cycles: [] } });
        expect(aggregations).toEqual([]);
    });

    it.each([
        ["sem permissão", { access: "no-permission" as const }, "Sem permissão para visualizar os ciclos deste contexto!"],
        ["inexistente", { stored: null }, "Recorrência não encontrada."],
        ["erro inesperado", { fails: true }, INTERNAL],
    ])("falha: %s", async (_, options, error) => {
        expect(await setup(options).run()).toEqual({ success: false, error });
    });
});
