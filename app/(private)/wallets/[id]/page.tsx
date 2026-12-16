import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getWalletDetails, getWalletStatement } from "@/features/wallet-profile/factory";
import { WalletProfileSearchParamsSchema } from "@/features/wallet-profile/schemas/wallet-profile-search-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { WalletProfileAdaptiveConfig } from "@/modules/wallets/ui/views/wallet-profile";

interface Props {
    params: Promise<{ id: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function WalletProfilePage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const [rawParams, rawSearchParams] = await Promise.all([props.params, props.searchParams]);
    const params = IdParamSchema.safeParse(rawParams);
    if (!params.success) notFound();
    const walletId = params.data.id;

    const profile = await getWalletDetails(session, walletId);
    if (!profile.success) {
        console.error("[WalletProfilePage] Falha ao carregar carteira:", profile.error);
        return <ErrorView title="Erro ao carregar carteira" error={profile.error} />;
    }
    if (!profile.data) notFound();

    const query = WalletProfileSearchParamsSchema.safeParse(rawSearchParams ?? {});
    const statement = await getWalletStatement(session, {
        walletId,
        ...(query.success ? query.data : { pageRequest: { page: 1, pageSize: 10 }, filter: {} }),
    });
    if (!statement.success) {
        console.error("[WalletProfilePage] Falha ao carregar movimentações:", statement.error);
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                walletId,
                profile: profile.data,
                initialMovements: statement.success ? statement.data : null,
            }}
            {...WalletProfileAdaptiveConfig}
        />
    );
}
