import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { listInstallments } from "@/features/installments-overview/factory";
import { getSession } from "@/lib/server/session";
import { InstallmentsOverviewConfig } from "@/modules/installments/ui/views/installments-overview";

export default async function InstallmentsPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listInstallments(session, { pageRequest: { page: 1, pageSize: 1000 }, filters: { status: "ALL" } });

    if (!result.success) {
        console.error(
            "[InstallmentsPage] Falha ao carregar parcelamentos:",
            result.error
        );
        return (
            <ErrorView
                title="Erro ao carregar parcelamentos"
                error={result.error}
            />
        );
    }

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={result.data.data}
            {...InstallmentsOverviewConfig}
        />
    );
}
