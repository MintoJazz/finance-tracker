import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getFormOptions, getInstallment } from "@/features/update-installment/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { EditInstallmentModalConfig } from "@/features/update-installment/view";
import { success } from "@/types/result.types";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditInstallmentModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const result = await getInstallment(session, id);
    if (!result.success) {
        console.error(`[EditInstallmentModalPage] Falha ao carregar o parcelamento ${id}:`, result.error);
        return <ErrorView title="Erro ao carregar parcelamento" error={result.error} />;
    }
    if (!result.data) notFound();

    const wallets = result.data.type === "MONTHLY" ? await getFormOptions(session) : success([]);
    if (!wallets.success) {
        console.error("[EditInstallmentModalPage] Falha ao carregar as carteiras:", wallets.error);
        return <ErrorView title="Erro ao carregar parcelamento" error={wallets.error} />;
    }

    const initialViewport = await getDeviceViewport();

    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ installment: result.data, wallets: wallets.data }}
            {...EditInstallmentModalConfig}
        />
    );
}
