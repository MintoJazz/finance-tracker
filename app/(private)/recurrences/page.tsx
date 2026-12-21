import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { listRecurrences } from "@/features/recurrences-overview/factory";
import { RecurrencesSearchParamsSchema } from "@/features/recurrences-overview/schemas/list-recurrences.schema";
import { RecurrencesOverviewConfig } from "@/features/recurrences-overview/view";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RecurrencesPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const parsed = RecurrencesSearchParamsSchema.safeParse(await props.searchParams);
    const { page, pageSize, ...filters } = parsed.success
        ? parsed.data
        : { page: 1, pageSize: 10, active: "ALL" as const };

    const result = await listRecurrences(session, { pageRequest: { page, pageSize }, filters });
    if (!result.success) {
        console.error("[RecurrencesPage] Falha ao carregar recorrências:", result.error);
        return <ErrorView title="Erro ao carregar recorrências" error={result.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={result.data} {...RecurrencesOverviewConfig} />;
}
