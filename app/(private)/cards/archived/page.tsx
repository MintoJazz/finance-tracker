import { redirect } from "next/navigation";
import { ArchivedPageLayout } from "@/components/archived/archived-page-layout";
import { ErrorView } from "@/components/error-view";
import { listArchivedCards } from "@/features/archived-cards/factory";
import { getSession } from "@/lib/server/session";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedCardsConfig } from "@/features/archived-cards/view";
import { getDeviceViewport } from "@/lib/device";

export default async function ArchivedCardsPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listArchivedCards(session, { page: 1, pageSize: 50 });
    if (!result.success) {
        console.error("[ArchivedCardsPage] Falha ao carregar cartões arquivados:", result.error);
        return (
            <ArchivedPageLayout title="Cartões Arquivados" backHref="/cards">
                <ErrorView title="Erro ao carregar cartões" error={result.error} />
            </ArchivedPageLayout>
        );
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ArchivedPageLayout title="Cartões Arquivados" description="Gerencie e recupere seus cartões arquivados." backHref="/cards">
            <ViewContainer initialViewport={initialViewport} data={result.data.data} {...ArchivedCardsConfig} />
        </ArchivedPageLayout>
    );
}
