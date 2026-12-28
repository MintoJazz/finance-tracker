import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getPlannerTotals, listPlannerCycles, listPlannerRecurrences } from "@/features/agreements-planner/factory";
import {
    PlannerFiltersSchema,
    PlannerPeriodSchema,
} from "@/features/agreements-planner/schemas/planner-search-params.schema";
import { AgreementsPlannerConfig } from "@/features/agreements-planner/view";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Fora do menu enquanto a factory devolver dados de exemplo (DIR-UX-005).
export default async function PlannerPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const searchParams = await props.searchParams;
    const filters = PlannerFiltersSchema.safeParse(searchParams);
    const period = PlannerPeriodSchema.safeParse(searchParams);

    const [planner, totals, recurrences] = await Promise.all([
        listPlannerCycles(session, filters.success ? filters.data : { offset: 0 }),
        getPlannerTotals(session, period.success ? period.data : { offset: 0 }),
        listPlannerRecurrences(session),
    ]);

    if (!planner.success) {
        console.error("[PlannerPage] Falha ao carregar os ciclos:", planner.error);
        return <ErrorView title="Erro ao carregar o planner" error={planner.error} />;
    }
    if (!totals.success) console.error("[PlannerPage] Falha ao carregar os totais:", totals.error);
    if (!recurrences.success) console.error("[PlannerPage] Falha ao carregar as recorrências:", recurrences.error);

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                planner: planner.data,
                totals: totals.success ? totals.data : null,
                recurrences: recurrences.success ? recurrences.data : null,
            }}
            {...AgreementsPlannerConfig}
        />
    );
}
