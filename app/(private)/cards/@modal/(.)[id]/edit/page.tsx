import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getCard } from "@/features/update-card/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { EditCardModalConfig } from "@/modules/cards/ui/views/edit-card-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditCardModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();

    const result = await getCard(session, params.data.id);
    if (!result.success) {
        console.error("[EditCardModalPage] Falha ao carregar cartão:", result.error);
        return <ErrorView title="Erro ao carregar cartão" error={result.error} />;
    }
    // Cartão arquivado não se altera (DIR-DOM-010).
    const card = result.data;
    if (!card || card.isArchived) notFound();

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ id: card.id, defaultValues: { name: card.name, limit: card.limit, closingDay: card.closingDay, dueDay: card.dueDay } }}
            {...EditCardModalConfig}
        />
    );
}
