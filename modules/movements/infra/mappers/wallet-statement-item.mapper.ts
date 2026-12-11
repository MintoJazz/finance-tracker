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
    type StatementSide,
    type StatementTypeLabels,
} from "./statement-item.helpers";

/**
 * Extrato visto de uma carteira (conta de custódia, um ativo): crédito aumenta o saldo e
 * entrada de dinheiro é favorável; a contraparte de custódia é origem ou destino.
 */

export const WALLET_ENTRY_TYPES: StatementEntryTypes = {
    DIRECT: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    ACCRUAL: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    CLAIM_OPENING: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    SETTLEMENT: "SETTLEMENT",
    CLAIM_PAYMENT: "SETTLEMENT",
    CLAIM_RECEIPT: "SETTLEMENT",
    TRANSFER: "TRANSFER",
    ADJUSTMENT: "ADJUSTMENT",
    REVERSAL: "REVERSAL",
};

export const WALLET_TYPE_LABELS: StatementTypeLabels = {
    ...COMMON_TYPE_LABELS,
    SETTLEMENT: "Pagamento",
};

function relationOf(
    account: MovementCounterpartAccount,
    side: StatementSide
): MovementCounterpartRelation | null {
    switch (account) {
        case "WALLET":
        case "RESERVE":
            return side === "DEBIT" ? "to" : "from";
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

/** A outra custódia não é destino de navegação a partir da carteira. */
function isNavigable(account: MovementCounterpartAccount): boolean {
    return (
        account === "CREDIT" ||
        account === "PAYABLE" ||
        account === "RECEIVABLE" ||
        account === "INSTALLMENT"
    );
}

export class WalletStatementItemMapper {
    static toListItem(row: MovementStatementRow): MovementListItem {
        const side = sideOf(row);
        const kind = resolveKind(WALLET_ENTRY_TYPES, row.entry.type, side);
        const balance = counterpartBalance(row);

        return {
            id: row.id,
            entryId: row.entry.id,
            date: toCivilString(row.entry.dueDate),
            title: row.entry.description,
            kind,
            typeLabel: WALLET_TYPE_LABELS[kind],
            effect: side === "CREDIT" ? "increase" : "decrease",
            favorable: side === "CREDIT" && kind !== "REVERSAL",
            amount: Math.abs(row.amount),
            isReversed: row.entry.reversedBy !== null,
            counterpart: balance
                ? {
                      account: balance.balanceType,
                      id: balance.id,
                      name: balance.name,
                      appearance: balance.appearance ?? null,
                      relation: relationOf(balance.balanceType, side),
                      navigable: isNavigable(balance.balanceType),
                  }
                : NO_COUNTERPART,
        };
    }
}
