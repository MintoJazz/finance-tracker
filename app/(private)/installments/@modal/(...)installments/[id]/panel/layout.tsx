import { notFound, redirect } from "next/navigation";
import { ErrorView } from "@/components/error-view";
import { RouteSideDrawer } from "@/components/side-drawer";
import { getInstallment } from "@/features/installment-profile/factory";
import { InstallmentPanel } from "@/features/installment-panel/view";
import { INSTALLMENTS_HREF } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string }>;
    children: React.ReactNode;
}

/** Desenha o painel do parcelamento; as rotas de editar e ajustar entram como filhas e abrem aninhadas nele. */
export default async function InstallmentPanelLayout({ params: rawParams, children }: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await rawParams);
    if (!params.success) notFound();

    const result = await getInstallment(session, params.data.id);
    if (!result.success) {
        console.error("[InstallmentPanelLayout] Falha ao carregar parcelamento:", result.error);
        return (
            <RouteSideDrawer title="Parcelamento" closeTo={INSTALLMENTS_HREF}>
                <ErrorView title="Erro ao carregar parcelamento" error={result.error} />
            </RouteSideDrawer>
        );
    }
    if (!result.data) notFound();

    return <InstallmentPanel installment={result.data}>{children}</InstallmentPanel>;
}
