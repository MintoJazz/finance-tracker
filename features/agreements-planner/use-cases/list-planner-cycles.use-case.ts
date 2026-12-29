import { resolveMonthHorizon } from "@/domain/cycles/core/resolve-month-horizon";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import { PLANNER_GROUP_BY_STATUS } from "../schemas/planner-group.schema";
import type { PlannerFilters } from "../schemas/planner-search-params.schema";
import type { PlannerCycles } from "../types";
import type { LoadPlannerCycles } from "./load-planner-cycles";

export type ListPlannerCyclesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    loadPlannerCycles: LoadPlannerCycles;
    now?: () => Date;
};

export function makeListPlannerCycles({ findSpaceAccess, loadPlannerCycles, now = () => new Date() }: ListPlannerCyclesDeps) {
    return (session: Session, filters: PlannerFilters): Promise<Result<PlannerCycles>> =>
        runWithSpaceAccess(session, { useCase: "ListPlannerCycles", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar o planner deste contexto!" }, findSpaceAccess, async () => {
            const today = now();
            const { horizon, ...period } = resolveMonthHorizon({ filters, today });
            const loaded = await loadPlannerCycles(session.contextId, { period }, today);
            const q = filters.q?.toLocaleLowerCase("pt-BR");

            const matches = loaded.filter(
                ({ cycle, category }) =>
                    (!q ||
                        [cycle.agreement.target.name, category?.name ?? ""].some((name) =>
                            name.toLocaleLowerCase("pt-BR").includes(q),
                        )) &&
                    (!filters.type || cycle.agreement.type === filters.type) &&
                    (!filters.direction || cycle.direction === filters.direction) &&
                    (!filters.group || PLANNER_GROUP_BY_STATUS[cycle.status] === filters.group),
            );

            return success({ horizon, unfilteredTotal: loaded.length, cycles: matches.map(({ cycle }) => cycle) });
        });
}
