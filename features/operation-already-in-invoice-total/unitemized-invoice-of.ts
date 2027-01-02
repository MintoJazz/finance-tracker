import { invoiceAt } from "@/domain/cycles/core/itemize-invoices";
import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";

/** A fatura em que a compra cai, a escolhida ou a da data, se ela tem valor a detalhar. */
export function unitemizedInvoiceOf({ base, intents }: PartialOperationDraft, { accounts }: Pick<OperationOptions, "accounts">): UnitemizedInvoice | undefined {
    const day = intents?.CHOOSE_CARD_INVOICE?.from || base?.dueDate;
    const card = accounts.find(({ id, kind }) => id === base?.accountId && kind === "CREDIT");
    return day ? invoiceAt(card?.unitemizedInvoices ?? [], day) : undefined;
}
