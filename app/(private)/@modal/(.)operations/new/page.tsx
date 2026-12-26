import { redirect } from "next/navigation";
import { getInitialOptions } from "@/features/record-operation/factory";
import { parseOperationSeed } from "@/features/record-operation/schemas/operation-seed-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { OperationWizard } from "./wizard";

export interface NewOperationModalPageProps {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** A operação, aberta de qualquer tela por `operationHref`; a origem só pré-preenche. */
export default async function NewOperationModalPage(props: NewOperationModalPageProps) {
    const session = await getSession();
    if (!session) redirect("/login");

    const seed = parseOperationSeed((await props.searchParams) ?? {});

    // Sem as opções não há o que lançar: o modal abre com o erro no lugar do formulário.
    const options = await getInitialOptions(session);
    if (!options.success) console.error("[NewOperationModalPage] Falha ao carregar opções:", options.error);

    const initialViewport = await getDeviceViewport();
    return (
        <OperationWizard
            key={`operation-${seed.nature ?? "none"}-${seed.accountId ?? "0"}`}
            seed={seed}
            options={options.success ? options.data : null}
            loadError={options.success ? null : options.error}
            initialViewport={initialViewport}
        />
    );
}
