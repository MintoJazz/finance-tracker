import { cyclePaymentBlocker } from "@/domain/cycles/core/plan-cycle-payment";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { LoadCycleToPay } from "./load-cycle-to-pay";

export type GetCycleToPayDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    loadCycleToPay: LoadCycleToPay;
    now?: () => Date;
};

/** O que a tela de pagar mostra ao abrir. Valores em centavos. */
export interface CyclePaymentPreview {
    nature: "PAY" | "RECEIVE";
    /** Nome do acordo. */
    description: string;
    /** O que falta quitar do que já foi lançado; volta ao gravar, para comparar. */
    remaining: number;
    /** Valor sugerido: o que falta ou, sem lançamento, o previsto. */
    suggestedAmount: number;
    /** Cartão que paga o acordo, quando há um. */
    cardId: number | null;
}

/** Lê o ciclo para abrir o pagamento, ou diz por que ele não pode ser pago. Nada aqui vale ao gravar. */
export function makeGetCycleToPay({ findSpaceAccess, loadCycleToPay, now = () => new Date() }: GetCycleToPayDeps) {
    return (session: Session, ref: CycleRef): Promise<Result<CyclePaymentPreview>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "GetCycleToPay",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para registrar pagamentos neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { cycle, cardId } = await loadCycleToPay(session.contextId, ref, now());
                const blocker = cyclePaymentBlocker(cycle);
                if (blocker) return failure(blocker);
                return success({
                    nature: cycle.direction === "CREDIT" ? "RECEIVE" : "PAY",
                    description: cycle.description,
                    remaining: cycle.remaining,
                    suggestedAmount: cycle.hasEntries ? cycle.remaining : cycle.expected,
                    cardId,
                });
            },
        );
}
