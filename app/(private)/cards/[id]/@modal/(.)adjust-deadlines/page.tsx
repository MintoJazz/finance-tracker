import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getCard } from "@/features/adjust-card-deadlines/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { AdjustCardDeadlinesModalConfig } from "@/modules/cards/ui/views/adjust-card-deadlines-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function AdjustCardDeadlinesModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();

    const result = await getCard(session, params.data.id);
    if (!result.success) {
        console.error("[AdjustCardDeadlinesModalPage] Falha ao carregar cartão:", result.error);
        return <ErrorView title="Erro ao carregar cartão" error={result.error} />;
    }
    // Cartão arquivado não se altera (DIR-DOM-010).
    const card = result.data;
    if (!card || card.isArchived) notFound();

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ id: card.id, name: card.name, closingDay: card.closingDay, dueDay: card.dueDay }}
            {...AdjustCardDeadlinesModalConfig}
        />
    );
}
