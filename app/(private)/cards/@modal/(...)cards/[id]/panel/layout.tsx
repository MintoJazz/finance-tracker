import { notFound, redirect } from "next/navigation";
import { ErrorView } from "@/components/error-view";
import { RouteSideDrawer } from "@/components/side-drawer";
import { getCardDetails } from "@/features/card-profile/factory";
import { CardPanel } from "@/features/card-panel/view";
import { CARDS_HREF } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string }>;
    children: React.ReactNode;
}

/** Desenha o painel do cartão; as rotas de editar e ajustar entram como filhas e abrem aninhadas nele. */
export default async function CardPanelLayout({ params: rawParams, children }: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await rawParams);
    if (!params.success) notFound();

    const result = await getCardDetails(session, params.data.id);
    if (!result.success) {
        console.error("[CardPanelLayout] Falha ao carregar cartão:", result.error);
        return (
            <RouteSideDrawer title="Cartão" closeTo={CARDS_HREF}>
                <ErrorView title="Erro ao carregar cartão" error={result.error} />
            </RouteSideDrawer>
        );
    }
    if (!result.data) notFound();

    return <CardPanel card={result.data}>{children}</CardPanel>;
}
