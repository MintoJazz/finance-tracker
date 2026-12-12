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
    type StatementSide,
    type StatementTypeLabels,
} from "./statement-item.helpers";

/**
 * Extrato visto de uma carteira (conta de custódia, um ativo): crédito aumenta o saldo e
 * entrada de dinheiro é favorável; a contraparte de custódia é origem ou destino.
 */

/** Quitar é pagar quando o dinheiro sai e receber quando entra. */
const SETTLEMENT_BY_SIDE = { CREDIT: "RECEIPT", DEBIT: "SETTLEMENT" } as const;

export const WALLET_ENTRY_TYPES: StatementEntryTypes = {
    DIRECT: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    ACCRUAL: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    CLAIM_OPENING: { CREDIT: "INCOME", DEBIT: "EXPENSE" },
    SETTLEMENT: SETTLEMENT_BY_SIDE,
    CLAIM_PAYMENT: SETTLEMENT_BY_SIDE,
    CLAIM_RECEIPT: SETTLEMENT_BY_SIDE,
    TRANSFER: "TRANSFER",
    ADJUSTMENT: "ADJUSTMENT",
    REVERSAL: "REVERSAL",
};

export const WALLET_TYPE_LABELS: StatementTypeLabels = {
    ...COMMON_TYPE_LABELS,
    SETTLEMENT: "Pagamento",
};

/** A outra custódia é destino do que sai e origem do que entra. */
function linkLabel(side: StatementSide, type: AccountType, period: LinkPeriod | null): string {
    const direction = side === "DEBIT" ? "destino" : "origem";
    if (type === "WALLET") return `Carteira de ${direction}`;
    if (type === "RESERVE") return `Reserva de ${direction}`;
    return commonLinkLabel(type, period);
}

export class WalletStatementItemMapper {
    static toListItem(
        row: MovementStatementRow,
        resolvePeriod: LinkPeriodResolver
    ): MovementListItem {
        const side = sideOf(row);
        const kind = resolveKind(WALLET_ENTRY_TYPES, row.entry.type, side);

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
            links: buildLinks(
                row,
                (type, period) => linkLabel(side, type, period),
                resolvePeriod
            ),
        };
    }
}
