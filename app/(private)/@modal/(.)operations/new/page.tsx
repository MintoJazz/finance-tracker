import { redirect } from "next/navigation";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import { PayCycleSeedSchema } from "@/domain/operations/models/pay-cycle.schema";
import { getCycleToPay } from "@/features/pay-cycle/factory";
import { getInitialOptions } from "@/features/record-operation/factory";
import { parseOperationSeed } from "@/features/record-operation/schemas/operation-seed-params.schema";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import type { Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import { OperationWizard } from "./wizard";

export interface NewOperationModalPageProps {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

const cycleOf = ({ kind }: OperationSeed) =>
    kind?.key === "PAY_CYCLE" ? PayCycleSeedSchema.safeParse(kind.slice).data?.cycle : undefined;

/** O seed de pagar um ciclo só diz qual é: o resto é lido agora, e o servidor confere de novo ao gravar. */
async function completeSeed(session: Session, seed: OperationSeed): Promise<Result<OperationSeed>> {
    const cycle = cycleOf(seed);
    if (!cycle) return { success: true, data: seed };

    const result = await getCycleToPay(session, cycle);
    if (!result.success) return result;
    const { nature, agreement, parcel, dueDate, period, remaining, suggestedAmount, needsCategory, cardId, walletId } = result.data;
    return {
        success: true,
        data: {
            ...seed,
            nature,
            description: agreement.name,
            amount: suggestedAmount > 0 ? suggestedAmount : undefined,
            ...(cardId !== null && { accountId: cardId, accountKind: "CREDIT" as const }),
            ...(walletId !== null && { accountId: walletId, accountKind: "WALLET" as const }),
            kind: { key: "PAY_CYCLE", slice: { cycle, remaining, total: suggestedAmount, needsCategory, preview: { agreement, parcel, dueDate, period, expected: suggestedAmount } } },
        },
    };
}

/** A operação, aberta de qualquer tela por `operationHref`; a origem só pré-preenche. */
export default async function NewOperationModalPage(props: NewOperationModalPageProps) {
    const session = await getSession();
    if (!session) redirect("/login");

    const seed = parseOperationSeed((await props.searchParams) ?? {});

    // Sem as opções não há o que lançar: o modal abre com o erro no lugar do formulário.
    const [options, completed] = await Promise.all([getInitialOptions(session), completeSeed(session, seed)]);
    if (!options.success) console.error("[NewOperationModalPage] Falha ao carregar opções:", options.error);
    const loadError = !options.success ? options.error : !completed.success ? completed.error : null;
    const cycle = cycleOf(seed);

    const initialViewport = await getDeviceViewport();
    return (
        <OperationWizard
            key={`operation-${seed.nature ?? "none"}-${seed.accountId ?? "0"}-${cycle ? `${cycle.type}-${cycle.id}-${cycle.from}` : "none"}-${JSON.stringify(seed.intents ?? "none")}`}
            seed={completed.success ? completed.data : seed}
            options={options.success ? options.data : null}
            loadError={loadError}
            initialViewport={initialViewport}
        />
    );
}
