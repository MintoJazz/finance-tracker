import { cyclePaymentBlocker, needsCategoryToPay } from "@/domain/cycles/core/plan-cycle-payment";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { EntityOption } from "@/types/entity.types";
import type { Session } from "@/types/session.types";
import type { LoadCycleToPay } from "./load-cycle-to-pay";

export type GetCycleToPayDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    loadCycleToPay: LoadCycleToPay;
    findWallet: (id: number, contextId: number) => Promise<{ isArchived: boolean } | null>;
    now?: () => Date;
};

/** O que a tela de pagar mostra ao abrir. Valores em centavos. */
export interface CyclePaymentPreview {
    nature: "PAY" | "RECEIVE";
    agreement: EntityOption;
    /** "Parcela 3 de 10"; nulo fora do parcelamento. */
    parcel: string | null;
    dueDate: string;
    /** O período do ciclo; `null` no acordo avulso, que cabe em qualquer fatura. */
    period: CycleRange | null;
    /** O que falta quitar do que já foi lançado; volta ao gravar, para comparar. */
    remaining: number;
    /** Valor sugerido: o que falta ou, sem lançamento, o previsto. */
    suggestedAmount: number;
    /** O acordo não tem categoria, e o pagamento precisa de uma. */
    needsCategory: boolean;
    /** Cartão que paga o acordo, quando há um. */
    cardId: number | null;
    /** Carteira sugerida no acordo, quando há uma ativa. */
    walletId: number | null;
}

/** Lê o ciclo para abrir o pagamento, ou diz por que ele não pode ser pago. Nada aqui vale ao gravar. */
export function makeGetCycleToPay({ findSpaceAccess, loadCycleToPay, findWallet, now = () => new Date() }: GetCycleToPayDeps) {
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
                const { cycle, agreement, parcel, period, cardId, walletId } = await loadCycleToPay(session.contextId, ref, now());
                const blocker = cyclePaymentBlocker(cycle);
                if (blocker) return failure(blocker);
                const wallet = walletId === null ? null : await findWallet(walletId, session.contextId);
                return success({
                    nature: cycle.direction === "CREDIT" ? "RECEIVE" : "PAY",
                    agreement,
                    parcel,
                    dueDate: cycle.dueDate,
                    period,
                    remaining: cycle.remaining,
                    suggestedAmount: cycle.hasEntries ? cycle.remaining : cycle.expected,
                    needsCategory: needsCategoryToPay(cycle),
                    cardId,
                    walletId: wallet && !wallet.isArchived ? walletId : null,
                });
            },
        );
}
