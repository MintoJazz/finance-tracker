import { notFound, redirect } from "next/navigation";
import { ErrorView } from "@/components/error-view";
import { RouteSideDrawer } from "@/components/side-drawer";
import { getWalletDetails } from "@/features/wallet-profile/factory";
import { WalletPanel } from "@/features/wallet-panel/view";
import { WALLETS_HREF } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string }>;
    children: React.ReactNode;
}

/** Desenha o painel da carteira; a rota de edição entra como filha e abre aninhada nele. */
export default async function WalletPanelLayout({ params: rawParams, children }: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await rawParams);
    if (!params.success) notFound();

    const result = await getWalletDetails(session, params.data.id);
    if (!result.success) {
        console.error("[WalletPanelLayout] Falha ao carregar carteira:", result.error);
        return (
            <RouteSideDrawer title="Carteira" closeTo={WALLETS_HREF}>
                <ErrorView title="Erro ao carregar carteira" error={result.error} />
            </RouteSideDrawer>
        );
    }
    if (!result.data) notFound();

    return <WalletPanel wallet={result.data}>{children}</WalletPanel>;
}
