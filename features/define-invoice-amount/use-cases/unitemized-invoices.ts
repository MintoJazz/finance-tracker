import { planItemization, toAdjustedInvoices, type AdjustedInvoice, type InvoicePart } from "@/domain/cycles/core/itemize-invoices";
import { invoiceAdjustmentDay } from "@/domain/cycles/core/plan-invoice-amount";
import type { CyclePeriodLookup } from "@/domain/cycles/core/cycle.types";
import type { UnitemizedInvoice } from "@/domain/cycles/models/unitemized-invoice.schema";
import { buildInvoiceAdjustment } from "@/domain/movements/core/build-invoice-adjustment";
import type { EntryRecord, LiveEntry } from "@/domain/movements/models/entry.schema";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";

export type UnitemizedInvoicesPorts = {
    listLiveAdjustments: (contextId: number, balanceIds: number[]) => Promise<LiveEntry[]>;
    lookupPeriods: (balanceIds: number[]) => Promise<CyclePeriodLookup>;
};

async function loadAdjusted({ listLiveAdjustments, lookupPeriods }: UnitemizedInvoicesPorts, contextId: number, cardIds: number[]): Promise<Map<number, AdjustedInvoice[]>> {
    const adjustments = await listLiveAdjustments(contextId, cardIds);
    if (adjustments.length === 0) return new Map();
    const periodOf = await lookupPeriods(cardIds);
    return new Map(
        cardIds.map((cardId) => [
            cardId,
            toAdjustedInvoices(
                cardId,
                adjustments.filter(({ movements }) => movements.some(({ balanceId }) => balanceId === cardId)),
                (date) => periodOf({ balanceId: cardId, date: civilToLocalMidnight(date) }),
            ),
        ]),
    );
}

/** As faturas com valor a detalhar, por cartão, para o formulário oferecer a opção. Quem chama já checou o acesso. */
export function makeListUnitemizedInvoices(ports: UnitemizedInvoicesPorts) {
    return async (contextId: number, cardIds: number[]): Promise<Map<number, UnitemizedInvoice[]>> => {
        const adjusted = await loadAdjusted(ports, contextId, cardIds);
        return new Map([...adjusted].map(([cardId, invoices]) => [cardId, invoices.map(({ from, to, amount }) => ({ from, to, amount }))]));
    };
}

export type ItemizeInvoicesPorts = UnitemizedInvoicesPorts & {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
    createReversal: (contextId: number, entryId: number) => Promise<{ id: number }>;
    now?: () => Date;
};

export type ItemizeInvoices = (contextId: number, cardId: number, parts: InvoicePart[]) => Promise<void>;

/**
 * Tira do valor não detalhado o que vai ser lançado, na transação de quem lança, que também checa o acesso e o cartão. O
 * ajuste antigo é estornado, e o novo fica com o que sobrou.
 */
export function makeItemizeInvoices({ lockBalance, createEntry, createReversal, now = () => new Date(), ...ports }: ItemizeInvoicesPorts): ItemizeInvoices {
    return async (contextId: number, cardId: number, parts: InvoicePart[]): Promise<void> => {
        await lockBalance(contextId, cardId);
        const invoices = (await loadAdjusted(ports, contextId, [cardId])).get(cardId) ?? [];
        for (const { invoice, left } of planItemization(invoices, parts)) {
            for (const id of invoice.adjustmentIds) await createReversal(contextId, id);
            if (left > 0) await createEntry(contextId, buildInvoiceAdjustment({ cardId, amount: left, day: invoiceAdjustmentDay(invoice.to, toCivilString(now())) }));
        }
    };
}
