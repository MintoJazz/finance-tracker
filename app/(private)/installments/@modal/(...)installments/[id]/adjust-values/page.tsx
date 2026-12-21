import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getInstallment } from "@/features/adjust-installment-values/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { AdjustInstallmentValuesModalConfig } from "@/modules/installments/ui/views/adjust-installment-values-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function AdjustInstallmentValuesModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const result = await getInstallment(session, id);
    if (!result.success) {
        console.error(`[AdjustInstallmentValuesModalPage] Falha ao carregar o parcelamento ${id}:`, result.error);
        return <ErrorView title="Erro ao carregar parcelamento" error={result.error} />;
    }
    if (!result.data) notFound();

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ installment: result.data }}
            {...AdjustInstallmentValuesModalConfig}
        />
    );
}
