import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import { breakDownInvoice, invoiceAmountBlocker, type InvoiceBreakdown } from "@/domain/cycles/core/plan-invoice-amount";
import type { CycleToPay } from "@/domain/cycles/core/plan-cycle-payment";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { LiveEntry } from "@/domain/movements/models/entry.schema";
import { toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { InvoiceRef } from "../schemas/define-invoice-amount.schema";

/** As portas já ligadas à transação de quem chama. */
export type LoadInvoiceTx = {
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
    loadCycle: (contextId: number, ref: CycleRef, today: Date) => Promise<{ cycle: CycleToPay }>;
    listLiveEntries: (balanceId: number, contextId: number, period: CycleRange | null) => Promise<LiveEntry[]>;
};

export interface LoadedInvoice {
    cardName: string;
    to: string;
    dueDate: string;
    breakdown: InvoiceBreakdown;
}

/** A fatura como está no razão, ou o motivo de ela não aceitar um valor definido. */
export async function loadInvoice(tx: LoadInvoiceTx, contextId: number, { cardId, from }: InvoiceRef, today: Date): Promise<LoadedInvoice> {
    const card = assertCardAcceptsEntry(await tx.findCard(cardId, contextId));
    const ref: CycleRef = { type: "CARD_INVOICE", id: cardId, from };
    const blocker = invoiceAmountBlocker(ref, toCivilString(today));
    if (blocker) throw new DomainError(blocker);

    const { cycle } = await tx.loadCycle(contextId, ref, today);
    const entries = await tx.listLiveEntries(cardId, contextId, { from, to: cycle.to });
    return { cardName: card.name, to: cycle.to, dueDate: cycle.dueDate, breakdown: breakDownInvoice(cardId, entries) };
}
