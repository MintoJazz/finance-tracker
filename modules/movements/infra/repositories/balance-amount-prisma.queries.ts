import { prisma } from "@/lib/server/prisma";
import type { IBalanceAmountQueries } from "@/modules/movements/application/interfaces/balance-amount-queries.interface";

export class BalanceAmountPrismaQueries implements IBalanceAmountQueries {
    async sumByBalance(balanceIds: number[]): Promise<Map<number, number>> {
        const amounts = new Map<number, number>(balanceIds.map((id) => [id, 0]));
        if (balanceIds.length === 0) return amounts;

        const grouped = await prisma.movement.groupBy({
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
    }
}
