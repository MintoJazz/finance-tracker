import type { CyclePeriodLookup } from "@/domain/cycles/core/cycle.types";
import type { LinkPeriodResolver } from "../mappers/statement-item.helpers";
import type { MovementStatementRow } from "./movement-statement.fetcher";

/** O que o extrato usa de `cycles` para achar o ciclo de uma data (DIR-ARQ-016). */
export interface CyclePeriodFinder {
    lookup(balanceIds: number[]): Promise<CyclePeriodLookup>;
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
