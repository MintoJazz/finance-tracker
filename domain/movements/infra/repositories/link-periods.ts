import type { LinkPeriod } from "@/types/account-link.types";
import type { LinkPeriodResolver } from "../mappers/statement-item.helpers";
import type { MovementStatementRow } from "./movement-statement-prisma.fetcher";

/**
 * O que o extrato usa de `cycles` para achar o ciclo de uma data (DIR-ARQ-016). Declarado por
 * quem consome e ligado na factory (DIR-ARQ-024).
 */
export interface CyclePeriodFinder {
    lookup(balanceIds: number[]): Promise<(ref: { balanceId: number; date: Date }) => LinkPeriod | null>;
}

/**
 * Faturas dos cartões ligados aos lançamentos da página, em uma consulta só (nenhuma, se não
 * houver cartão). O ciclo é o da competência do lançamento, não o do caixa (DIR-DB-041).
 */
export async function resolveLinkPeriods(
    rows: MovementStatementRow[],
    periodFetcher: CyclePeriodFinder
): Promise<LinkPeriodResolver> {
    const cardIds = rows.flatMap((row) =>
        row.entry.movements
            .filter((leg) => leg.balance.balanceType === "CREDIT" && leg.balanceId !== row.balanceId)
            .map((leg) => leg.balanceId)
    );
    const lookup = await periodFetcher.lookup(cardIds);
    return (cardId, entry) =>
        lookup({ balanceId: cardId, date: entry.competanceDate ?? entry.dueDate });
}
