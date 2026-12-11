import { toCivilString } from "@/modules/agreements/application/services/civil-date";
import type {
    MovementCounterpartAccount,
    MovementCounterpartRelation,
    MovementListItem,
} from "@/modules/movements/models/movement-list-item.schema";
import type { MovementStatementRow } from "../fetchers/movement-statement.fetcher";
import {
    COMMON_TYPE_LABELS,
    NO_COUNTERPART,
    counterpartBalance,
    resolveKind,
    sideOf,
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

function relationOf(account: MovementCounterpartAccount): MovementCounterpartRelation | null {
    switch (account) {
        case "WALLET":
        case "RESERVE":
            return "paid-with";
        case "CREDIT":
            return "invoice";
        case "PAYABLE":
        case "RECEIVABLE":
        case "INSTALLMENT":
            return "contract";
        case "CATEGORY":
            return null;
    }
}

export class CardStatementItemMapper {
    static toListItem(row: MovementStatementRow): MovementListItem {
        const side = sideOf(row);
        const kind = resolveKind(CARD_ENTRY_TYPES, row.entry.type, side);
        const balance = counterpartBalance(row);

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
            counterpart: balance
                ? {
                      account: balance.balanceType,
                      id: balance.id,
                      name: balance.name,
                      appearance: balance.appearance ?? null,
                      relation: relationOf(balance.balanceType),
                      navigable: balance.balanceType !== "CATEGORY",
                  }
                : NO_COUNTERPART,
        };
    }
}
