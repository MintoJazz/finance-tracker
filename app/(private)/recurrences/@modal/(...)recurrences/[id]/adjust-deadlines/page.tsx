import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getRecurrence } from "@/features/adjust-recurrence-deadlines/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { AdjustRecurrenceDeadlinesModalConfig } from "@/modules/recurrences/ui/views/adjust-recurrence-deadlines-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function AdjustRecurrenceDeadlinesModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const result = await getRecurrence(session, id);
    if (!result.success) {
        console.error("[AdjustRecurrenceDeadlinesModalPage] Falha ao carregar a recorrência:", result.error);
        return <ErrorView title="Erro ao carregar o formulário" error={result.error} />;
    }
    const recurrence = result.data;
    if (!recurrence || recurrence.isArchived) notFound();

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                balanceId: id,
                name: recurrence.name,
                frequency: recurrence.frequency,
                dueDay: recurrence.dueDay,
                dueMonth: recurrence.dueMonth,
                closingDay: recurrence.closingDay ?? null,
                closingMonth: recurrence.closingMonth ?? null,
            }}
            {...AdjustRecurrenceDeadlinesModalConfig}
        />
    );
}
