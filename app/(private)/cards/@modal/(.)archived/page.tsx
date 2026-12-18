import { redirect } from "next/navigation";
import { ArchivedSheet } from "@/components/archived/archived-sheet";
import { ErrorView } from "@/components/error-view";
import { listArchivedCards } from "@/features/archived-cards/factory";
import { getSession } from "@/lib/server/session";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedCardsConfig } from "@/features/archived-cards/view";
import { getDeviceViewport } from "@/lib/device";

export default async function ArchivedCardsModal() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listArchivedCards(session, { page: 1, pageSize: 50 });
    if (!result.success) {
        console.error("[ArchivedCardsModal] Falha ao carregar cartões arquivados:", result.error);
        return (
            <ArchivedSheet title="Cartões Arquivados">
                <ErrorView title="Erro ao carregar cartões" error={result.error} />
            </ArchivedSheet>
        );
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ArchivedSheet title="Cartões Arquivados" description="Gerencie e recupere seus cartões arquivados.">
            <ViewContainer initialViewport={initialViewport} data={result.data.data} {...ArchivedCardsConfig} />
        </ArchivedSheet>
    );
}
