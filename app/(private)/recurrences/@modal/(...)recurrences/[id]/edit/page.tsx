import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { getRecurrenceFormOptionsAction } from "@/modules/recurrences/ui/actions/get-recurrence-form-options.action";
import { getRecurrenceProfileAction } from "@/modules/recurrences/ui/actions/get-recurrence-profile.action";
import { EditRecurrenceModalConfig } from "@/modules/recurrences/ui/views/edit-recurrence-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditRecurrenceModalPage(props: Props) {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const { id } = await props.params;
    const balanceId = Number(id);
    if (Number.isNaN(balanceId) || balanceId <= 0) notFound();

    const [profileResult, optionsResult] = await Promise.all([
        getRecurrenceProfileAction(balanceId),
        getRecurrenceFormOptionsAction(),
    ]);
    if (!profileResult.success || !profileResult.data) notFound();

    if (!optionsResult.success) {
        console.error("[EditRecurrenceModalPage] Falha ao carregar as opções:", optionsResult.error);
        return <ErrorView title="Erro ao carregar o formulário" error={optionsResult.error} />;
    }
    const options = optionsResult.data;

    const { name, category } = profileResult.data;
    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{
                balanceId,
                name,
                categoryId: category?.parentId ?? null,
                subcategoryId: category?.id ?? null,
                options,
            }}
            {...EditRecurrenceModalConfig}
        />
    );
}
