import { redirect } from "next/navigation";
import { ArchivedPageLayout } from "@/components/archived/archived-page-layout";
import { ErrorView } from "@/components/error-view";
import { listArchivedRecurrences } from "@/features/archived-recurrences/factory";
import { getSession } from "@/lib/server/session";
import { ArchivedRecurrencesConfig } from "@/features/archived-recurrences/view";
import { ViewContainer } from "@/components/adaptive";
import { getDeviceViewport } from "@/lib/device";

export default async function ArchivedRecurrencesPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listArchivedRecurrences(session);
    if (!result.success) {
        console.error("[ArchivedRecurrencesPage] Falha ao carregar recorrências arquivadas:", result.error);
        return (
            <ArchivedPageLayout title="Recorrências Arquivadas" backHref="/recurrences">
                <ErrorView title="Erro ao carregar recorrências" error={result.error} />
            </ArchivedPageLayout>
        );
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ArchivedPageLayout
            title="Recorrências Arquivadas"
            description="Gerencie e recupere suas recorrências arquivadas." backHref="/recurrences"
        >
            <ViewContainer initialViewport={initialViewport} data={result.data} {...ArchivedRecurrencesConfig} />
        </ArchivedPageLayout>
    );
}
