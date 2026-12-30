import { civilToUtcDate } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";

export class OverdueBalancePrismaQueries {
    constructor(private readonly db: DbClient = prisma) {}

    /**
     * Ids das contas a pagar ou a receber do contexto com alguma conta vencida antes de `today` (dia
     * civil) e ainda em aberto, sem contar lançamentos estornados nem estornos (DIR-DB-025).
     *
     * O atraso é de cada competência, não da soma do acordo: a baixa conta mesmo feita hoje
     * (DIR-DOM-024), e o que foi pago adiantado num ciclo não esconde o atraso de outro. Cada baixa
     * abate a conta mais recente com competência igual ou anterior à dela; sem nenhuma, a primeira.
     */
    findOverdueBalanceIds = async (contextId: number, today: string): Promise<number[]> => {
        const rows = await this.db.$queryRaw<Array<{ balanceId: number }>>`
            WITH legs AS (
                SELECT m."balanceId",
                       COALESCE(e."competanceDate", e."dueDate")::date AS ref,
                       e."dueDate"::date AS due,
                       m.amount * CASE WHEN b."balanceType" = 'RECEIVABLE' THEN 1 ELSE -1 END AS amount
                FROM "Movement" m
                INNER JOIN "Entry" e ON e.id = m."entryId"
                INNER JOIN "Balance" b ON b.id = m."balanceId"
                WHERE b."contextId" = ${contextId}
                  AND b."balanceType" IN ('PAYABLE', 'RECEIVABLE')
                  AND e."reversesEntryId" IS NULL
                  AND NOT EXISTS (
                      SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = e.id
                  )
            ),
            bills AS (
                SELECT "balanceId", ref, MIN(due) AS due, SUM(amount) AS amount
                FROM legs
                WHERE amount > 0
                GROUP BY "balanceId", ref
            ),
            settled AS (
                SELECT l."balanceId",
                       COALESCE(
                           (SELECT MAX(b.ref) FROM bills b WHERE b."balanceId" = l."balanceId" AND b.ref <= l.ref),
                           (SELECT MIN(b.ref) FROM bills b WHERE b."balanceId" = l."balanceId")
                       ) AS ref,
                       SUM(-l.amount) AS amount
                FROM legs l
                WHERE l.amount < 0
                GROUP BY 1, 2
            )
            SELECT DISTINCT b."balanceId"
            FROM bills b
            LEFT JOIN settled s ON s."balanceId" = b."balanceId" AND s.ref = b.ref
            WHERE b.due < ${civilToUtcDate(today)}::date
              AND b.amount > COALESCE(s.amount, 0)
        `;
        return rows.map((row) => row.balanceId);
    };
}
