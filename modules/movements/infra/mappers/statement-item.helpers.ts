import type { MovementEntryType } from "@/modules/movements/models/movement-entry.schema";
import type {
    MovementCounterpart,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type { EntryType as PrismaEntryType } from "@/prisma/generated/prisma/client";
import type { MovementStatementRow } from "../fetchers/movement-statement.fetcher";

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
    TRANSFER: "Transferência",
    ADJUSTMENT: "Ajuste",
    REVERSAL: "Estorno",
};

/** Conta do outro lado do lançamento: a primeira perna que não é a da conta exibida. */
export function counterpartBalance(row: MovementStatementRow) {
    const leg =
        row.entry.movements.find((m) => m.balanceId !== row.balanceId) ??
        row.entry.movements[0];
    return leg?.balance ?? null;
}

/** Lançamento sem contraparte (ex.: ajuste simples). */
export const NO_COUNTERPART: MovementCounterpart = {
    account: null,
    id: null,
    name: null,
    appearance: null,
    relation: null,
    navigable: false,
};

/** Opções do filtro de tipos: os tipos que a busca do contexto sabe filtrar, com o rótulo dele. */
export function buildTypeOptions(
    types: readonly MovementEntryType[],
    labels: StatementTypeLabels
): MovementTypeOption[] {
    return types.map((value) => ({ value, label: labels[value] }));
}
