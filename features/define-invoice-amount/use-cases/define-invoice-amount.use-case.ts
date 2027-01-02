import {
    invoiceAdjustmentDay,
    planInvoiceAmount,
    planInvoiceAmountRemoval,
    type InvoiceAmountPlan,
    type InvoiceBreakdown,
} from "@/domain/cycles/core/plan-invoice-amount";
import { buildInvoiceAdjustment } from "@/domain/movements/core/build-invoice-adjustment";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { RunInTransaction } from "@/types/transaction.types";
import type { DefineInvoiceAmountInput, InvoiceRef } from "../schemas/define-invoice-amount.schema";
import { loadInvoice, type LoadInvoiceTx } from "./load-invoice";

export type DefineInvoiceAmountTx = LoadInvoiceTx & {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
};

export type DefineInvoiceAmountDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    runInTransaction: RunInTransaction<DefineInvoiceAmountTx>;
    now?: () => Date;
};

const ACCESS = { permission: "canManageBalances", deniedMessage: "Sem permissão para definir o valor de faturas neste contexto!" } as const;

/** Lê a fatura depois da trava, para um pagamento ao mesmo tempo esperar a vez, e grava a troca do ajuste. */
async function replaceAdjustment(tx: DefineInvoiceAmountTx, contextId: number, ref: InvoiceRef, today: Date, plan: (breakdown: InvoiceBreakdown) => InvoiceAmountPlan) {
    await tx.lockBalance(contextId, ref.cardId);
    const { to, breakdown } = await loadInvoice(tx, contextId, ref, today);
    const { reversals, adjustment } = plan(breakdown);
    for (const id of reversals) await tx.createReversal(contextId, id);
    if (adjustment !== 0) {
        await tx.createEntry(contextId, buildInvoiceAdjustment({ cardId: ref.cardId, amount: adjustment, day: invoiceAdjustmentDay(to, toCivilString(today)) }));
    }
}

/** Define o total de uma fatura: só a diferença para os lançamentos é gravada (`DIR-DOM-044`). */
export function makeDefineInvoiceAmount({ findSpaceAccess, runInTransaction, now = () => new Date() }: DefineInvoiceAmountDeps) {
    return (session: Session, { amount, ...ref }: DefineInvoiceAmountInput): Promise<Result<void>> =>
        runWithSpaceAccess(session, { useCase: "DefineInvoiceAmount", ...ACCESS }, findSpaceAccess, async () => {
            await runInTransaction((tx) => replaceAdjustment(tx, session.contextId, ref, now(), (breakdown) => planInvoiceAmount(breakdown, amount)));
            return success(undefined);
        });
}

/** Tira o valor definido por estorno: a fatura volta a ser a soma dos lançamentos. */
export function makeClearInvoiceAmount({ findSpaceAccess, runInTransaction, now = () => new Date() }: DefineInvoiceAmountDeps) {
    return (session: Session, ref: InvoiceRef): Promise<Result<void>> =>
        runWithSpaceAccess(session, { useCase: "ClearInvoiceAmount", ...ACCESS }, findSpaceAccess, async () => {
            await runInTransaction((tx) => replaceAdjustment(tx, session.contextId, ref, now(), planInvoiceAmountRemoval));
            return success(undefined);
        });
}
