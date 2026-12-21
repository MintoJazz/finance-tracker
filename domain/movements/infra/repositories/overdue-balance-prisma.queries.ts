import { civilToUtcDate } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";

export class OverdueBalancePrismaQueries {
    constructor(private readonly db: DbClient = prisma) {}

    /**
     * Ids das contas a pagar ou a receber do contexto com valor em aberto vencido antes de `today`
     * (dia civil), sem contar lançamentos estornados nem estornos (DIR-DB-025).
     */
    findOverdueBalanceIds = async (contextId: number, today: string): Promise<number[]> => {
        const rows = await this.db.$queryRaw<Array<{ balanceId: number }>>`
            SELECT m."balanceId"
            FROM "Movement" m
            INNER JOIN "Entry" e ON e.id = m."entryId"
            INNER JOIN "Balance" b ON b.id = m."balanceId"
            WHERE b."contextId" = ${contextId}
              AND b."balanceType" IN ('PAYABLE', 'RECEIVABLE')
              AND e."reversesEntryId" IS NULL
              AND NOT EXISTS (
                  SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = e.id
              )
              AND e."dueDate"::date < ${civilToUtcDate(today)}::date
            GROUP BY m."balanceId", b."balanceType"
            HAVING SUM(m.amount * CASE WHEN b."balanceType" = 'RECEIVABLE' THEN 1 ELSE -1 END) > 0
        `;
        return rows.map((row) => row.balanceId);
    };
}
