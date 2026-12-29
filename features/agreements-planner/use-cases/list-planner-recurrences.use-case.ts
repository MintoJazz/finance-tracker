import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { PlannerRecurrence } from "../types";

export type ListPlannerRecurrencesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    listAllRecurrences: (contextId: number) => Promise<PlannerRecurrence[]>;
};

export function makeListPlannerRecurrences({ findSpaceAccess, listAllRecurrences }: ListPlannerRecurrencesDeps) {
    return (session: Session): Promise<Result<PlannerRecurrence[]>> =>
        runWithSpaceAccess(session, { useCase: "ListPlannerRecurrences", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar o planner deste contexto!" }, findSpaceAccess, async () => {
            const recurrences = await listAllRecurrences(session.contextId);
            return success(
                recurrences.toSorted((a, b) => a.recurrence.name.localeCompare(b.recurrence.name, "pt-BR")),
            );
        });
}
