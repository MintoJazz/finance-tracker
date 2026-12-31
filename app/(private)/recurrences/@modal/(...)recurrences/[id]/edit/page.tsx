import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getRecurrence, getFormOptions } from "@/features/update-recurrence/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { EditRecurrenceModalConfig } from "@/features/update-recurrence/view";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditRecurrenceModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const result = await getRecurrence(session, id);
    if (!result.success) {
        console.error("[EditRecurrenceModalPage] Falha ao carregar a recorrência:", result.error);
        return <ErrorView title="Erro ao carregar o formulário" error={result.error} />;
    }
    const recurrence = result.data;
    if (!recurrence || recurrence.isArchived) notFound();

    const options = await getFormOptions(session);
    if (!options.success) {
        console.error("[EditRecurrenceModalPage] Falha ao carregar as opções:", options.error);
        return <ErrorView title="Erro ao carregar o formulário" error={options.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                id,
                name: recurrence.name,
                categoryId: recurrence.category?.parentId ?? null,
                subcategoryId: recurrence.category?.id ?? null,
                direction: recurrence.direction,
                paymentMethod: recurrence.paymentMethod,
                options: options.data,
            }}
            {...EditRecurrenceModalConfig}
        />
    );
}
