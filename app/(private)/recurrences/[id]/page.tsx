import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getRecurrence, getRecurrenceCycles } from "@/features/recurrence-profile/factory";
import { RecurrenceCycleFiltersSchema } from "@/features/recurrence-profile/schemas/recurrence-profile-search-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { RecurrenceProfileAdaptiveConfig } from "@/modules/recurrences/ui/views/recurrence-profile";

interface Props {
    params: Promise<{ id: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RecurrenceProfilePage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const filters = RecurrenceCycleFiltersSchema.safeParse((await props.searchParams) ?? {});

    const result = await getRecurrence(session, id);
    if (!result.success) {
        console.error("[RecurrenceProfilePage] Falha ao carregar a recorrência:", result.error);
        return <ErrorView title="Erro ao carregar recorrência" error={result.error} />;
    }
    if (!result.data) notFound();

    const cycles = await getRecurrenceCycles(session, id, filters.success ? filters.data : {});
    if (!cycles.success) console.error("[RecurrenceProfilePage] Falha ao carregar os ciclos:", cycles.error);

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ balanceId: id, profile: result.data, initialCyclesData: cycles.success ? cycles.data : null }}
            {...RecurrenceProfileAdaptiveConfig}
        />
    );
}
