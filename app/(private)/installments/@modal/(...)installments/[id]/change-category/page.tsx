import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getInstallment, getFormOptions } from "@/features/change-installment-category/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { ChangeInstallmentCategoryModalConfig } from "@/modules/installments/ui/views/change-installment-category-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function ChangeInstallmentCategoryModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const [result, options] = await Promise.all([getInstallment(session, id), getFormOptions(session)]);
    if (!result.success) {
        console.error(`[ChangeInstallmentCategoryModalPage] Falha ao carregar o parcelamento ${id}:`, result.error);
        return <ErrorView title="Erro ao carregar parcelamento" error={result.error} />;
    }
    if (!result.data) notFound();
    if (!options.success) {
        console.error("[ChangeInstallmentCategoryModalPage] Falha ao carregar as opções:", options.error);
        return <ErrorView title="Erro ao carregar o formulário" error={options.error} />;
    }

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ installment: result.data, options: options.data }}
            {...ChangeInstallmentCategoryModalConfig}
        />
    );
}
