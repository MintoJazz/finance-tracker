import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { getRecurrenceFormOptionsAction } from "@/modules/recurrences/ui/actions/get-recurrence-form-options.action";
import { CreateRecurrenceModalConfig } from "@/modules/recurrences/ui/views/create-recurrence-modal";

export default async function CreateRecurrenceModalPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const optionsResult = await getRecurrenceFormOptionsAction();

    if (!optionsResult.success) {
        console.error("[CreateRecurrenceModalPage] Falha ao carregar as opções:", optionsResult.error);
        return <ErrorView title="Erro ao carregar o formulário" error={optionsResult.error} />;
    }
    const options = optionsResult.data;

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ options }}
            {...CreateRecurrenceModalConfig}
        />
    );
}
