import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { CyclePeriodLookup } from "@/domain/cycles/core/cycle.types";
import { resolveCycleStart } from "@/domain/cycles/core/cycle-start";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";

/**
 * Descobre em qual ciclo cada data cai, para vínculos (DIR-ARQ-016). Uma consulta só, com os
 * contratos e as regras das contas pedidas; o resto é conta de datas. Não soma lançamentos.
 *
 * Mecânica de `cycles` sem porta, usada pela infra de quem projeta (DIR-ARQ-013).
 */
export class CyclePeriodPrismaFetcher {
    constructor(private readonly db: Pick<DbClient, "agreement"> = prisma) {}

    lookup = async (balanceIds: number[]): Promise<CyclePeriodLookup> => {
        if (balanceIds.length === 0) return () => null;

        const agreements = await this.db.agreement.findMany({
            where: { balanceId: { in: [...new Set(balanceIds)] } },
            select: {
                balanceId: true,
                frequency: true,
                interval: true,
                startsAt: true,
                endsAt: true,
                rules: true,
                balance: { select: { balanceType: true } },
            },
        });
        const byBalanceId = new Map(agreements.map((a) => [a.balanceId, a]));

        return ({ balanceId, date }) => {
            const agreement = byBalanceId.get(balanceId);
            if (!agreement) return null;
            const [window] = CycleWindowEngine.generateWindows({
                agreement: { ...agreement, startsAt: resolveCycleStart(agreement.balance.balanceType, agreement.startsAt) },
                rules: agreement.rules,
                window: { from: date, to: date },
                anchorMode: "OVERLAP",
            });
            return window?.range ?? null;
        };
    }

    /** O ciclo de uma conta que contém a data civil. */
    findPeriod = async (balanceId: number, date: string) => (await this.lookup([balanceId]))({ balanceId, date: civilToLocalMidnight(date) });
}
