import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { getFormOptions } from "@/features/create-installment/factory";
import { getSession } from "@/lib/server/session";
import { CreateInstallmentModalConfig } from "@/modules/installments/ui/views/create-installment-modal";

export default async function CreateInstallmentModalPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const optionsResult = await getFormOptions(session);

    if (!optionsResult.success) {
        console.error("[CreateInstallmentModalPage] Falha ao carregar as opções:", optionsResult.error);
        return <ErrorView title="Erro ao carregar o formulário" error={optionsResult.error} />;
    }
    const options = optionsResult.data;

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ options }}
            {...CreateInstallmentModalConfig}
        />
    );
}
