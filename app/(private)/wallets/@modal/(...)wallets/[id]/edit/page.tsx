import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getWallet } from "@/features/update-wallet/factory";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";
import { UpdateWalletModalConfig } from "@/features/update-wallet/views/update-wallet-modal";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditWalletModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();

    const result = await getWallet(session, params.data.id);
    if (!result.success) {
        console.error("[EditWalletModalPage] Falha ao carregar carteira:", result.error);
        return <ErrorView title="Erro ao carregar carteira" error={result.error} />;
    }
    // Carteira arquivada não tem formulário de edição (DIR-DOM-010).
    if (!result.data || result.data.isArchived) notFound();

    const initialViewport = await getDeviceViewport();
    return (
        <ViewContainer
            initialViewport={initialViewport}
            data={{ id: result.data.id, name: result.data.name }}
            {...UpdateWalletModalConfig}
        />
    );
}
