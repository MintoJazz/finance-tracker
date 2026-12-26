import { redirect } from "next/navigation";
import { ErrorView } from "@/components/error-view";
import { getInitialOptions } from "@/features/record-operation/factory";
import { parseOperationSeed } from "@/features/record-operation/schemas/operation-seed-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { OperationWizard } from "./wizard";

interface Props {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Rota de prova do redesenho de `operations` (`DEC-030`): não substitui a rota atual. */
export default async function NewOperationProofModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const seed = parseOperationSeed((await props.searchParams) ?? {});

    const options = await getInitialOptions(session);
    if (!options.success) {
        console.error("[NewOperationProofModalPage] Falha ao carregar opções:", options.error);
        return <ErrorView title="Erro ao abrir nova operação" error={options.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <OperationWizard key={`op-proof-${seed.nature ?? "none"}-${seed.accountId ?? "0"}`} seed={seed} options={options.data} initialViewport={initialViewport} />;
}
