import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { InvoiceRef } from "../schemas/define-invoice-amount.schema";
import { loadInvoice, type LoadInvoiceTx } from "./load-invoice";

export type GetInvoiceAmountDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<LoadInvoiceTx>;
    now?: () => Date;
};

/** O que a tela mostra ao abrir. Valores em centavos. */
export interface InvoiceAmountPreview {
    cardName: string;
    dueDate: string;
    /** O total de agora, com o valor definido, se houver. */
    total: number;
    launched: number;
    /** Já tem um valor definido, que dá para remover. */
    isDefined: boolean;
}

export function makeGetInvoiceAmount({ findSpaceAccess, runInTransaction, now = () => new Date() }: GetInvoiceAmountDeps) {
    return (session: Session, ref: InvoiceRef): Promise<Result<InvoiceAmountPreview>> =>
        runWithSpaceAccess(
            session,
            { useCase: "GetInvoiceAmount", permission: "canManageBalances", deniedMessage: "Sem permissão para definir o valor de faturas neste contexto!" },
            findSpaceAccess,
            async () => {
                const { cardName, dueDate, breakdown } = await runInTransaction((tx) => loadInvoice(tx, session.contextId, ref, now()));
                const { launched, unitemized, adjustmentIds } = breakdown;
                return success({ cardName, dueDate, total: Math.max(0, launched + unitemized), launched, isDefined: adjustmentIds.length > 0 });
            },
        );
}
