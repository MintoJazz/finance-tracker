import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getCardCycleDetail, getCardDetails, listCardStatementEntries } from "@/features/card-profile/factory";
import { CardProfileSearchParamsSchema } from "@/features/card-profile/schemas/card-profile-search-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { CardProfileAdaptiveConfig } from "@/modules/cards/ui/views/card-profile";

interface Props {
    params: Promise<{ id: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CardProfilePage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const [rawParams, rawSearchParams] = await Promise.all([props.params, props.searchParams]);
    const params = IdParamSchema.safeParse(rawParams);
    if (!params.success) notFound();
    const cardId = params.data.id;

    const profile = await getCardDetails(session, cardId);
    if (!profile.success) {
        console.error("[CardProfilePage] Falha ao carregar cartão:", profile.error);
        return <ErrorView title="Erro ao carregar cartão" error={profile.error} />;
    }
    if (!profile.data) notFound();

    const query = CardProfileSearchParamsSchema.parse(rawSearchParams ?? {});
    const cycle = await getCardCycleDetail(session, { cardId, range: query.range });
    if (!cycle.success) {
        console.error("[CardProfilePage] Falha ao carregar fatura:", cycle.error);
    }

    const range = cycle.success ? { from: cycle.data.from, to: cycle.data.to } : query.range;
    const statement = await listCardStatementEntries(session, {
        cardId,
        pageRequest: query.pageRequest,
        filter: { ...query.filter, ...range },
    });
    if (!statement.success) {
        console.error("[CardProfilePage] Falha ao carregar lançamentos:", statement.error);
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                cardId,
                profile: profile.data,
                initialDetail: cycle.success ? cycle.data : null,
                initialMovements: statement.success ? statement.data : null,
                range,
            }}
            {...CardProfileAdaptiveConfig}
        />
    );
}
