import { isPayment, planCycleUndo } from "@/domain/cycles/core/plan-cycle-undo";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { DomainError } from "@/lib/domain-error";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { LoadCycleToPay } from "./load-cycle-to-pay";

export type UndoCyclePaymentTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    loadCycleToPay: LoadCycleToPay;
    listLiveEntries: (balanceId: number, contextId: number, period: CycleRange | null) => Promise<LiveEntry[]>;
    findInvoicePeriod: (cardId: number, date: string) => Promise<CycleRange | null>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
};

export type UndoCyclePaymentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<UndoCyclePaymentTx>;
    now?: () => Date;
};

/** Desfaz o pagamento de um ciclo por estorno (`DIR-DB-029`): nada é apagado. */
export function makeUndoCyclePayment({ findSpaceAccess, runInTransaction, now = () => new Date() }: UndoCyclePaymentDeps) {
    return (session: Session, ref: CycleRef): Promise<Result<void>> =>
        runWithSpaceAccess(
            session,
            {
                useCase: "UndoCyclePayment",
                permission: "canManageBalances",
                deniedMessage: "Sem permissão para desfazer pagamentos neste contexto!",
            },
            findSpaceAccess,
            async () => {
                const { contextId } = session;
                await runInTransaction(async (tx) => {
                    await tx.lockBalance(contextId, ref.id);
                    const { cycle, period } = await tx.loadCycleToPay(contextId, ref, now());
                    const undo = planCycleUndo(cycle, await tx.listLiveEntries(ref.id, contextId, period));

                    for (const { cardId, date } of undo.invoices) {
                        // Trava o cartão também: um pagamento da fatura ao mesmo tempo espera a vez.
                        await tx.lockBalance(contextId, cardId);
                        const invoice = await tx.findInvoicePeriod(cardId, date);
                        if (!invoice) continue;
                        const invoiceRef: CycleRef = { type: "CARD_INVOICE", id: cardId, from: invoice.from };
                        const entries = await tx.listLiveEntries(cardId, contextId, invoice);
                        if (entries.some((entry) => isPayment(invoiceRef, "DEBIT", entry))) {
                            throw new DomainError("A fatura em que este pagamento caiu já foi paga. Desfaça primeiro o pagamento da fatura.");
                        }
                    }

                    for (const { id } of undo.entries) await tx.createReversal(contextId, id);
                });
                return success(undefined);
            },
        );
}
