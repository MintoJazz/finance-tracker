import type { CyclePeriodPrismaFetcher } from "@/modules/cycles/infra/repositories/cycle-period-prisma.fetcher";
import type { LinkPeriodResolver } from "../mappers/statement-item.helpers";
import type { MovementStatementRow } from "./movement-statement.fetcher";

/**
 * Faturas dos cartões ligados aos lançamentos da página, em uma consulta só (nenhuma, se não
 * houver cartão). O ciclo é o da competência do lançamento, não o do caixa (DIR-DB-041).
 */
export async function resolveLinkPeriods(
    rows: MovementStatementRow[],
    periodFetcher: Pick<CyclePeriodPrismaFetcher, "lookup">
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
