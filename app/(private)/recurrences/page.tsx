import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { listRecurrences } from "@/features/recurrences-overview/factory";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { RecurrencesOverviewConfig } from "@/modules/recurrences/ui/views/recurrences-overview";

export default async function RecurrencesPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    // Provisório até a etapa 6: a view legada filtra e pagina no cliente.
    const result = await listRecurrences(session, { pageRequest: { page: 1, pageSize: 1000 }, filters: { active: "ALL" } });
    if (!result.success) {
        console.error("[RecurrencesPage] Falha ao carregar recorrências:", result.error);
        return <ErrorView title="Erro ao carregar recorrências" error={result.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={result.data.data} {...RecurrencesOverviewConfig} />;
}
