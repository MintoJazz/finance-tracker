import { notFound, redirect } from "next/navigation";
import { ErrorView } from "@/components/error-view";
import { RouteSideDrawer } from "@/components/side-drawer";
import { getRecurrence } from "@/features/recurrence-profile/factory";
import { RecurrencePanel } from "@/features/recurrence-panel/view";
import { RECURRENCES_HREF } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string }>;
    children: React.ReactNode;
}

/** Desenha o painel da recorrência; as rotas de editar e ajustar entram como filhas e abrem aninhadas nele. */
export default async function RecurrencePanelLayout({ params: rawParams, children }: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await rawParams);
    if (!params.success) notFound();

    const result = await getRecurrence(session, params.data.id);
    if (!result.success) {
        console.error("[RecurrencePanelLayout] Falha ao carregar recorrência:", result.error);
        return (
            <RouteSideDrawer title="Recorrência" closeTo={RECURRENCES_HREF}>
                <ErrorView title="Erro ao carregar recorrência" error={result.error} />
            </RouteSideDrawer>
        );
    }
    if (!result.data) notFound();

    return <RecurrencePanel recurrence={result.data}>{children}</RecurrencePanel>;
}
