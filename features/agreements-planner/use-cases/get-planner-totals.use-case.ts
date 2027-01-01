import { resolveMonthHorizon } from "@/domain/cycles/core/resolve-month-horizon";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { PlannerPeriod } from "../schemas/planner-search-params.schema";
import type { PlannerCycle, PlannerTotals } from "../types";
import type { LoadPlannerCycles } from "./load-planner-cycles";

export type GetPlannerTotalsDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    loadPlannerCycles: LoadPlannerCycles;
    now?: () => Date;
};

export function makeGetPlannerTotals({ findSpaceAccess, loadPlannerCycles, now = () => new Date() }: GetPlannerTotalsDeps) {
    return (session: Session, filters: PlannerPeriod): Promise<Result<PlannerTotals>> =>
        runWithSpaceAccess(session, { useCase: "GetPlannerTotals", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar o planner deste contexto!" }, findSpaceAccess, async () => {
            const today = now();
            const { from, to } = resolveMonthHorizon({ filters, today });
            const cycles = await loadPlannerCycles(session.contextId, { period: { from, to } }, today);

            const unrecorded = cycles.filter(({ status }) => status === "UNRECORDED");
            const sum = (items: PlannerCycle[], direction: PlannerCycle["direction"], value: (cycle: PlannerCycle) => number) =>
                items.reduce((total, cycle) => total + (cycle.direction === direction ? value(cycle) : 0), 0);

            // O vencido sem registro já é contado à parte, tenha ou não valor.
            const undefinedAmount = cycles.filter(({ status, amount }) => amount === null && status !== "UNRECORDED");

            return success({
                toPay: sum(cycles, "DEBIT", ({ remaining }) => remaining),
                toReceive: sum(cycles, "CREDIT", ({ remaining }) => remaining),
                paid: sum(cycles, "DEBIT", ({ paid }) => paid ?? 0),
                received: sum(cycles, "CREDIT", ({ paid }) => paid ?? 0),
                projectedCount: cycles.filter(({ status, amount }) => status === "PROJECTED" && amount !== null).length,
                undefinedAmount: {
                    toPay: sum(undefinedAmount, "DEBIT", () => 1),
                    toReceive: sum(undefinedAmount, "CREDIT", () => 1),
                },
                unrecorded: {
                    count: unrecorded.length,
                    toPay: sum(unrecorded, "DEBIT", ({ amount }) => amount ?? 0),
                    toReceive: sum(unrecorded, "CREDIT", ({ amount }) => amount ?? 0),
                },
            });
        });
}
