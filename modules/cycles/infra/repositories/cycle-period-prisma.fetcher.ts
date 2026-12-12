import type { PrismaClient } from "@/prisma/generated/prisma/client";
import type { CycleRange } from "@/modules/cycles/models/cycle-primitives.schema";
import { CycleWindowEngine } from "@/modules/cycles/application/services/cycle-window.engine";

/** Conta com ciclo e a data de competência que cai em um deles. */
export interface CyclePeriodRef {
    balanceId: number;
    date: Date;
}

export type CyclePeriodLookup = (ref: CyclePeriodRef) => CycleRange | null;

/**
 * Descobre em qual ciclo cada data cai, para vínculos (DIR-ARQ-016). Uma consulta só, com os
 * contratos e as regras das contas pedidas; o resto é conta de datas. Não soma lançamentos.
 *
 * Mecânica de `cycles` sem porta, usada pela infra de quem projeta (DIR-ARQ-013).
 */
export class CyclePeriodPrismaFetcher {
    constructor(private readonly prisma: Pick<PrismaClient, "agreement">) {}

    async lookup(balanceIds: number[]): Promise<CyclePeriodLookup> {
        if (balanceIds.length === 0) return () => null;

        const agreements = await this.prisma.agreement.findMany({
            where: { balanceId: { in: [...new Set(balanceIds)] } },
            select: {
                balanceId: true,
                frequency: true,
                interval: true,
                startsAt: true,
                endsAt: true,
                rules: true,
            },
        });
        const byBalanceId = new Map(agreements.map((a) => [a.balanceId, a]));

        return ({ balanceId, date }) => {
            const agreement = byBalanceId.get(balanceId);
            if (!agreement) return null;
            const [window] = CycleWindowEngine.generateWindows({
                agreement,
                rules: agreement.rules,
                window: { from: date, to: date },
                anchorMode: "OVERLAP",
            });
            return window?.range ?? null;
        };
    }
}
