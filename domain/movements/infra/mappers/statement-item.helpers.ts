import type { MovementEntryType } from "@/domain/movements/models/movement-entry.schema";
import type {
    AccountLink,
    AccountType,
    LinkPeriod,
} from "@/types/account-link.types";
import type { MovementTypeOption } from "@/domain/movements/models/movement-list-item.schema";
import type { EntryType as PrismaEntryType } from "@/prisma/generated/prisma/client";
import type { MovementStatementRow } from "../repositories/movement-statement-prisma.fetcher";

/**
 * Funções auxiliares para os mappers de extrato. Não montam o item nem conhecem contexto:
 * cada `*-statement-item.mapper.ts` monta o próprio `MovementListItem` e usa o que precisar daqui.
 */

/** Lado contábil da perna da conta exibida, derivado do sinal (+ crédito, - débito; DIR-DB-025). */
export type StatementSide = "CREDIT" | "DEBIT";

export function sideOf(row: MovementStatementRow): StatementSide {
    return row.amount >= 0 ? "CREDIT" : "DEBIT";
}

/**
 * Natureza exibida de cada tipo contábil de lançamento, numa conta. Um valor fixo, ou um
 * por lado quando o mesmo lançamento significa coisas diferentes na entrada e na saída.
 */
export type StatementEntryTypes = Readonly<
    Record<PrismaEntryType, MovementEntryType | Readonly<Record<StatementSide, MovementEntryType>>>
>;

export function resolveKind(
    entryTypes: StatementEntryTypes,
    entryType: PrismaEntryType,
    side: StatementSide
): MovementEntryType {
    const mapping = entryTypes[entryType];
    return typeof mapping === "string" ? mapping : mapping[side];
}

export type StatementTypeLabels = Readonly<Record<MovementEntryType, string>>;

/** Rótulos que não mudam de uma conta para outra. Cada contexto sobrescreve o que for seu. */
export const COMMON_TYPE_LABELS: StatementTypeLabels = {
    INCOME: "Receita",
    EXPENSE: "Despesa",
    PURCHASE: "Compra",
    PROVISION: "Provisão",
    SETTLEMENT: "Quitação",
    RECEIPT: "Recebimento",
    TRANSFER: "Transferência",
    ADJUSTMENT: "Ajuste",
    REVERSAL: "Estorno",
};

/** Descobre a fatura de um cartão ligado ao lançamento. */
export type LinkPeriodResolver = (
    cardId: number,
    entry: MovementStatementRow["entry"]
) => LinkPeriod | null;

/** Rótulos de vínculo que não dependem da conta exibida; a custódia é de cada contexto. */
export function commonLinkLabel(
    type: Exclude<AccountType, "WALLET" | "RESERVE">,
    period: LinkPeriod | null
): string {
    switch (type) {
        case "CREDIT":
            // Só promete a fatura quando sabe qual é (DIR-ARQ-016)
            return period ? "Fatura" : "Cartão";
        case "PAYABLE":
            return "Conta a pagar";
        case "RECEIVABLE":
            return "Conta a receber";
        case "INSTALLMENT":
            return "Parcelamento";
        case "CATEGORY":
            return "Categoria";
    }
}

/** Contas do outro lado do lançamento, uma vez cada, sem a conta exibida. */
export function buildLinks(
    row: MovementStatementRow,
    labelOf: (type: AccountType, period: LinkPeriod | null) => string,
    resolvePeriod: LinkPeriodResolver
): AccountLink[] {
    const balances = new Map(
        row.entry.movements
            .filter((leg) => leg.balanceId !== row.balanceId)
            .map((leg) => [leg.balanceId, leg.balance])
    );

    return [...balances.values()].map((balance) => {
        const { id, name, balanceType: type, appearance, parent, agreement } = balance;
        // Só a página do cartão abre num ciclo
        const period = type === "CREDIT" ? resolvePeriod(id, row.entry) : null;
        // Aparência efetiva: a própria ou a da classificação
        const inherited = [appearance, parent?.appearance, parent?.parent?.appearance];
        return {
            type,
            label: labelOf(type, period),
            target: {
                id,
                name,
                icon: inherited.find((a) => a?.icon)?.icon ?? null,
                color: inherited.find((a) => a?.color)?.color ?? null,
            },
            ...(agreement?.frequency === "ONCE" && { isOneTime: true }),
            period,
        };
    });
}

/** Opções do filtro de tipos: os tipos que a busca do contexto sabe filtrar, com o rótulo dele. */
export function buildTypeOptions(
    types: readonly MovementEntryType[],
    labels: StatementTypeLabels
): MovementTypeOption[] {
    return types.map((value) => ({ value, label: labels[value] }));
}
