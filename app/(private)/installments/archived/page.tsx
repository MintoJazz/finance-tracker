import { redirect } from "next/navigation";
import { ArchivedPageLayout } from "@/components/archived/archived-page-layout";
import { ErrorView } from "@/components/error-view";
import { listArchivedInstallments } from "@/features/archived-installments/factory";
import { getSession } from "@/lib/server/session";
import { ArchivedInstallmentsConfig } from "@/features/archived-installments/view";
import { ViewContainer } from "@/components/adaptive";
import { getDeviceViewport } from "@/lib/device";

export default async function ArchivedInstallmentsPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listArchivedInstallments(session);
    if (!result.success) {
        console.error("[ArchivedInstallmentsPage] Falha ao carregar parcelamentos arquivados:", result.error);
        return (
            <ArchivedPageLayout title="Parcelamentos Arquivados" backHref="/installments">
                <ErrorView title="Erro ao carregar parcelamentos" error={result.error} />
            </ArchivedPageLayout>
        );
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ArchivedPageLayout
            title="Parcelamentos Arquivados"
            description="Gerencie e recupere seus parcelamentos arquivados." backHref="/installments"
        >
            <ViewContainer initialViewport={initialViewport} data={result.data} {...ArchivedInstallmentsConfig} />
        </ArchivedPageLayout>
    );
}
