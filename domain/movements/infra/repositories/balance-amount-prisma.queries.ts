import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";

/**
 * Soma dos lançamentos por conta (DIR-DB-025), sem os estornados nem os estornos (DIR-DB-049).
 * Devolve o valor com sinal e não sabe o que a conta é: quem chama interpreta (carteira lê como
 * saldo; cartão, como dívida quando negativo).
 *
 * A mesma definição de "lançamento que conta" está em `CycleAggregationPrismaFetcher` (domain/cycles,
 * DEC-019). Mudou aqui, mude lá; `tests/integration/ledger-consistency.integration.spec.ts` confere.
 */
export class BalanceAmountPrismaQueries {
    constructor(private readonly db: DbClient = prisma) {}

    /** Toda conta pedida vem no resultado; sem lançamentos, vale 0. */
    sumByBalance = async (balanceIds: number[]): Promise<Map<number, number>> => {
        const amounts = new Map<number, number>(balanceIds.map((id) => [id, 0]));
        if (balanceIds.length === 0) return amounts;

        const grouped = await this.db.movement.groupBy({
            by: ["balanceId"],
            where: {
                balanceId: { in: balanceIds },
                entry: { reversedBy: null, reversesEntryId: null },
            },
            _sum: { amount: true },
        });

        for (const { balanceId, _sum } of grouped) {
            amounts.set(balanceId, _sum.amount ?? 0);
        }
        return amounts;
    };
}
