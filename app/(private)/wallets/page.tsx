import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { listWallets } from "@/features/wallets-overview/factory";
import { WalletsSearchParamsSchema } from "@/features/wallets-overview/schemas/list-wallets.schema";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { WalletsOverviewConfig } from "@/features/wallets-overview/views/wallets-overview";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function WalletsPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const parsed = WalletsSearchParamsSchema.safeParse(await props.searchParams);
    const { page, pageSize, search } = parsed.success
        ? parsed.data
        : { page: 1, pageSize: 10, search: undefined };

    const result = await listWallets(session, { pageRequest: { page, pageSize }, search });
    if (!result.success) {
        console.error("[WalletsPage] Falha ao carregar carteiras:", result.error);
        return <ErrorView title="Erro ao carregar carteiras" error={result.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={result.data} {...WalletsOverviewConfig} />;
}
