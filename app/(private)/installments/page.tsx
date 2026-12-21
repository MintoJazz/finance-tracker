import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { listInstallments } from "@/features/installments-overview/factory";
import { InstallmentsSearchParamsSchema } from "@/features/installments-overview/schemas/list-installments.schema";
import { InstallmentsOverviewConfig } from "@/features/installments-overview/view";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function InstallmentsPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const parsed = InstallmentsSearchParamsSchema.safeParse(await props.searchParams);
    const { page, pageSize, ...filters } = parsed.success
        ? parsed.data
        : { page: 1, pageSize: 10, status: "ALL" as const };

    const result = await listInstallments(session, { pageRequest: { page, pageSize }, filters });
    if (!result.success) {
        console.error("[InstallmentsPage] Falha ao carregar parcelamentos:", result.error);
        return <ErrorView title="Erro ao carregar parcelamentos" error={result.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={result.data} {...InstallmentsOverviewConfig} />;
}
