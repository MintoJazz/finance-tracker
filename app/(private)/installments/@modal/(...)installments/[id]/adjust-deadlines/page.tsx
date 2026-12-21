import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getInstallment } from "@/features/adjust-installment-deadlines/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { AdjustInstallmentDeadlinesModalConfig } from "@/modules/installments/ui/views/adjust-installment-deadlines-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function AdjustInstallmentDeadlinesModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const result = await getInstallment(session, id);
    if (!result.success) {
        console.error(`[AdjustInstallmentDeadlinesModalPage] Falha ao carregar o parcelamento ${id}:`, result.error);
        return <ErrorView title="Erro ao carregar parcelamento" error={result.error} />;
    }
    if (!result.data) notFound();

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ installment: result.data }}
            {...AdjustInstallmentDeadlinesModalConfig}
        />
    );
}
