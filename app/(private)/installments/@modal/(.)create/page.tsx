import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getDeviceViewport } from "@/lib/device";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { getInstallmentFormOptionsAction } from "@/modules/installments/ui/actions/get-installment-form-options.action";
import { CreateInstallmentModalConfig } from "@/modules/installments/ui/views/create-installment-modal";

export default async function CreateInstallmentModalPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const optionsResult = await getInstallmentFormOptionsAction();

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
