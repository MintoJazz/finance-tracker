import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getFormOptions } from "@/features/create-recurrence/factory";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { CreateRecurrenceModalConfig } from "@/modules/recurrences/ui/views/create-recurrence-modal";

export default async function CreateRecurrenceModalPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const options = await getFormOptions(session);
    if (!options.success) {
        console.error("[CreateRecurrenceModalPage] Falha ao carregar as opções:", options.error);
        return <ErrorView title="Erro ao carregar o formulário" error={options.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{ options: options.data }} {...CreateRecurrenceModalConfig} />;
}
