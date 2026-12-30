import { describe, expect, it, vi } from "vitest";
import { resolveActions } from "@/components/actions/resolve";
import { PayCycleSeedSchema } from "@/domain/operations/models/pay-cycle.schema";
import type { PlannerCycle } from "../types";
import { option, plannerCycle } from "../use-cases/planner-fixtures";
import { PLANNER_CYCLE_COMMANDS, PLANNER_CYCLE_DRAWER_COMMANDS } from "./cycle";

const contextOf = (cycle: PlannerCycle) => ({
    item: cycle, findCycle: () => cycle, isRecurrenceEnabled: () => null, onSetRecurrenceEnabled: vi.fn(),
});
const payment = (patch: Partial<PlannerCycle> = {}, commands = PLANNER_CYCLE_COMMANDS) =>
    resolveActions(commands, contextOf(plannerCycle(7, 1000, patch))).find(({ id }) => id === "pay-cycle");

describe("Marcar pagamento", () => {
    it.each<[string, Partial<PlannerCycle>]>([
        ["pendente", {}],
        ["atrasado", { status: "OVERDUE" }],
        ["pago em parte", { status: "PARTIAL", paid: 400, remaining: 600 }],
        ["previsto, sem lançamento", { status: "PROJECTED", hasEntries: false }],
        ["vencido sem registro", { status: "UNRECORDED", hasEntries: false, remaining: 0 }],
        ["a receber", { direction: "CREDIT" }],
    ])("aparece no ciclo %s, no menu e na gaveta", (_name, patch) => {
        expect(payment(patch)?.label).toBe("Marcar pagamento");
        expect(payment(patch, PLANNER_CYCLE_DRAWER_COMMANDS)).toBeDefined();
    });

    it.each<[string, Partial<PlannerCycle>]>([
        ["pago", { status: "PAID", remaining: 0 }],
        ["transferido para a fatura", { status: "TRANSFERRED", remaining: 0 }],
        ["dispensado", { status: "WAIVED", remaining: 0 }],
        ["lançado e sem nada a pagar", { remaining: 0 }],
        ["com outra pessoa", { counterparty: { party: option(2, "Bruno"), mode: "MANUAL" } }],
    ])("não aparece no ciclo %s", (_name, patch) => {
        expect(payment(patch)).toBeUndefined();
    });

    it("não aparece no ciclo que já saiu da lista", () => {
        const context = { ...contextOf(plannerCycle(7, 1000)), findCycle: () => undefined };
        expect(resolveActions(PLANNER_CYCLE_DRAWER_COMMANDS, context)).toEqual([]);
    });

    it("abre a operação com o acordo e o início do ciclo, sem valor nem conta", () => {
        const url = new URL(payment({ agreement: { type: "RECURRENCE", target: option(7, "Aluguel") } })?.href ?? "", "http://x");
        expect(url.pathname).toBe("/operations/new");
        const intent = JSON.parse(url.searchParams.get("intent") ?? "");
        expect(intent.key).toBe("PAY_CYCLE");
        expect(PayCycleSeedSchema.parse(intent.slice)).toEqual({ cycle: { type: "RECURRENCE", id: 7, from: "2026-12-01" } });
        expect([...url.searchParams.keys()]).toEqual(["intent"]);
    });
});
