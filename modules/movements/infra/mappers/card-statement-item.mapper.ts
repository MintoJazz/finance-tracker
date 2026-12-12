import { toCivilString } from "@/modules/agreements/application/services/civil-date";
import type { AccountType, LinkPeriod } from "@/modules/movements/models/account-link.schema";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import type { MovementStatementRow } from "../fetchers/movement-statement.fetcher";
import {
    COMMON_TYPE_LABELS,
    buildLinks,
    commonLinkLabel,
    resolveKind,
    sideOf,
    type LinkPeriodResolver,
    type StatementEntryTypes,
    type StatementTypeLabels,
} from "./statement-item.helpers";

/**
 * Extrato visto de um cartão (uma dívida, DIR-UX-010): crédito reduz a dívida e é favorável;
 * a custódia do outro lado é quem pagou a fatura.
 */

export const CARD_ENTRY_TYPES: StatementEntryTypes = {
    DIRECT: "PURCHASE",
    ACCRUAL: "PURCHASE",
    CLAIM_OPENING: "PURCHASE",
    SETTLEMENT: "SETTLEMENT",
    CLAIM_PAYMENT: "SETTLEMENT",
    CLAIM_RECEIPT: "SETTLEMENT",
    TRANSFER: "TRANSFER",
    ADJUSTMENT: "ADJUSTMENT",
    REVERSAL: "REVERSAL",
};

export const CARD_TYPE_LABELS: StatementTypeLabels = {
    ...COMMON_TYPE_LABELS,
    SETTLEMENT: "Pagamento de fatura",
};

/** A custódia do outro lado é quem pagou a fatura. */
function linkLabel(type: AccountType, period: LinkPeriod | null): string {
    if (type === "WALLET" || type === "RESERVE") return "Pago com";
    return commonLinkLabel(type, period);
}

export class CardStatementItemMapper {
    static toListItem(
        row: MovementStatementRow,
        resolvePeriod: LinkPeriodResolver
    ): MovementListItem {
        const side = sideOf(row);
        const kind = resolveKind(CARD_ENTRY_TYPES, row.entry.type, side);

        return {
            id: row.id,
            entryId: row.entry.id,
            date: toCivilString(row.entry.dueDate),
            title: row.entry.description,
            kind,
            typeLabel: CARD_TYPE_LABELS[kind],
            effect: side === "CREDIT" ? "decrease" : "increase",
            favorable: side === "CREDIT" || kind === "SETTLEMENT" || kind === "REVERSAL",
            amount: Math.abs(row.amount),
            isReversed: row.entry.reversedBy !== null,
            links: buildLinks(row, linkLabel, resolvePeriod),
        };
    }
}
