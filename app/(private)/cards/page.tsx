import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { listCards } from "@/features/cards-overview/factory";
import { CardsSearchParamsSchema } from "@/features/cards-overview/schemas/list-cards.schema";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { CardsOverviewConfig } from "@/modules/cards/ui/views/cards-overview";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CardsPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const parsed = CardsSearchParamsSchema.safeParse(await props.searchParams);
    const { page, pageSize, search } = parsed.success ? parsed.data : { page: 1, pageSize: 10, search: undefined };

    const result = await listCards(session, { pageRequest: { page, pageSize }, search });
    if (!result.success) {
        console.error("[CardsPage] Falha ao carregar cartões:", result.error);
        return <ErrorView title="Erro ao carregar cartões" error={result.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={result.data} {...CardsOverviewConfig} />;
}
