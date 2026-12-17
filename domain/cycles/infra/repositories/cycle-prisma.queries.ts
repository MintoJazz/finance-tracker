import type { CycleRuleRecord } from "@/domain/cycles/core/cycle.types";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import { CycleAggregationPrismaFetcher } from "@/domain/cycles/infra/repositories/cycle-aggregation-prisma.fetcher";
import { CycleOption } from "@/domain/cycles/models/cycle-option.schema";
import { CycleMapper } from "@/domain/cycles/infra/mappers/cycle-option.mapper";
import { AgreementContextRecord, FindCycleRulesInWindowParams, AggregateCyclesParams, AggregatedCycleRow } from "@/domain/cycles/core/cycle.types";

export class CyclePrismaQueries {
    private readonly fetcher: CycleAggregationPrismaFetcher;

    constructor(private readonly db: DbClient = prisma) {
        this.fetcher = new CycleAggregationPrismaFetcher(db);
    }

    // ========================================================================
    // 1. BUSCA DE METADADOS (Balance + Agreement)
    // ========================================================================
    findAgreementContext = async (
        balanceId: number,
        contextId: number
    ): Promise<AgreementContextRecord | null> => {
        const agreement = await this.db.agreement.findFirst({
            where: {
                balanceId,
                balance: {
                    contextId,
                },
            },
            select: {
                balanceId: true,
                isActive: true,
                frequency: true,
                interval: true,
                startsAt: true,
                endsAt: true,
                balance: {
                    select: {
                        name: true,
                        balanceType: true,
                    },
                },
            },
        });

        if (!agreement) {
            return null;
        }

        return {
            balanceId: agreement.balanceId,
            balanceName: agreement.balance.name,
            balanceType: agreement.balance.balanceType,
            isActive: agreement.isActive,
            frequency: agreement.frequency,
            interval: agreement.interval,
            startsAt: agreement.startsAt,
            endsAt: agreement.endsAt,
        };
    }

    // ========================================================================
    // 2. BUSCA DE REGRAS NO HORIZONTE (Com 1 de folga para cada lado em 1 query)
    // ========================================================================
    findCycleRulesInWindow = async (
        params: FindCycleRulesInWindowParams
    ): Promise<CycleRuleRecord[]> => {
        const { agreementId, contextId, from, to } = params;

        const rows = await this.db.$queryRaw<CycleRuleRecord[]>(Prisma.sql`
            WITH boundary_rules AS (
                (
                    -- 1. Regra Ancora: ate 2 ultimas regras com effectiveFrom <= from (regra ativa e predecessora imediata para ciclos ponte)
                    SELECT
                        r.id,
                        r."agreementId",
                        r."dueDay",
                        r."dueMonth",
                        r."closingDay",
                        r."closingMonth",
                        r."effectiveFrom"
                    FROM "CycleRule" r
                    INNER JOIN "Balance" b ON b.id = r."agreementId"
                    WHERE r."agreementId" = ${agreementId}
                      AND b."contextId" = ${contextId}
                      AND r."effectiveFrom" <= ${from}::date
                    ORDER BY r."effectiveFrom" DESC
                    LIMIT 2
                )
                UNION
                (
                    -- Fallback caso todas as regras comecem depois de from: garante a 1a regra do acordo
                    SELECT
                        r.id,
                        r."agreementId",
                        r."dueDay",
                        r."dueMonth",
                        r."closingDay",
                        r."closingMonth",
                        r."effectiveFrom"
                    FROM "CycleRule" r
                    INNER JOIN "Balance" b ON b.id = r."agreementId"
                    WHERE r."agreementId" = ${agreementId}
                      AND b."contextId" = ${contextId}
                    ORDER BY r."effectiveFrom" ASC
                    LIMIT 1
                )
                UNION
                (
                    -- 2. Regras intermediarias dentro de (from, to]
                    SELECT
                        r.id,
                        r."agreementId",
                        r."dueDay",
                        r."dueMonth",
                        r."closingDay",
                        r."closingMonth",
                        r."effectiveFrom"
                    FROM "CycleRule" r
                    INNER JOIN "Balance" b ON b.id = r."agreementId"
                    WHERE r."agreementId" = ${agreementId}
                      AND b."contextId" = ${contextId}
                      AND r."effectiveFrom" > ${from}::date
                      AND r."effectiveFrom" <= ${to}::date
                )
                UNION
                (
                    -- 3. Regra Posterior: ate 2 regras apos to para fechar o effectiveTo e ciclos ponte
                    SELECT
                        r.id,
                        r."agreementId",
                        r."dueDay",
                        r."dueMonth",
                        r."closingDay",
                        r."closingMonth",
                        r."effectiveFrom"
                    FROM "CycleRule" r
                    INNER JOIN "Balance" b ON b.id = r."agreementId"
                    WHERE r."agreementId" = ${agreementId}
                      AND b."contextId" = ${contextId}
                      AND r."effectiveFrom" > ${to}::date
                    ORDER BY r."effectiveFrom" ASC
                    LIMIT 2
                )
            )
            SELECT *
            FROM boundary_rules
            ORDER BY "effectiveFrom" ASC;
        `);

        return rows;
    }

    // ========================================================================
    // 3. AGREGAÇÃO EM LOTE / UNITÁRIA (delegada ao fetcher comum)
    // ========================================================================
    aggregateCycles = async (
        params: AggregateCyclesParams
    ): Promise<AggregatedCycleRow[]> => {
        return this.fetcher.aggregate(params);
    }

    // ========================================================================
    // 4. AGREGAÇÃO PROJETADA COMO OPÇÃO DE CICLO
    // ========================================================================
    aggregateCycleOptions = async (params: AggregateCyclesParams): Promise<CycleOption[]> => {
        const rows = await this.aggregateCycles(params);
        return rows.map((row) => CycleMapper.toCycleOption(row, params.balanceId));
    }
}
