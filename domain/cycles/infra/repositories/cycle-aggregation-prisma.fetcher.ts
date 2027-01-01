import { format } from "date-fns";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import { CycleStatusSqlBuilder } from "@/domain/cycles/infra/repositories/cycle-status-sql.registry";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import { CycleTransferStatusPolicy } from "@/domain/cycles/core/cycle-transfer-status.policy";
import type {
    AggregateCyclesParams,
    AggregatedCycleRow,
} from "@/domain/cycles/core/cycle.types";

/** Perna que recebeu a dívida transferida por um ciclo. */
interface TransferDestinationLeg {
    /** Início da janela do ciclo de origem ("YYYY-MM-DD"), que o identifica. */
    originFrom: string;
    /** `null`: conta de outro contexto. */
    balanceId: number | null;
    /** Competência da transferência ("YYYY-MM-DD"), que cai em um ciclo do destino. */
    refDate: string;
}

const civilKey = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Mecânica comum de agregação de ciclos (`DIR-ARQ-013`): recebe as janelas já decididas
 * pela aplicação do contexto e devolve linhas cruas, com polaridade e situação resolvidas no SQL.
 * O ciclo transferido acompanha a situação do ciclo de destino (`DIR-DOM-037`).
 * Não tem porta nem conhece contexto; cada `*Queries` de contexto o compõe e projeta com o próprio mapper.
 * Mora em `infra/repositories/` porque usa SQL cru (`DIR-ARQ-011`).
 */
export class CycleAggregationPrismaFetcher {
    constructor(private readonly db: DbClient = prisma) {}

    aggregate = async (
        params: AggregateCyclesParams
    ): Promise<AggregatedCycleRow[]> => {
        return this.aggregateFollowingTransfers(params, []);
    }

    /**
     * Agrega e, para os ciclos transferidos, troca a situação pela que o destino determina.
     * @param path Contas já percorridas, para não entrar em laço se a dívida voltar à origem.
     */
    private aggregateFollowingTransfers = async (
        params: AggregateCyclesParams,
        path: number[]
    ): Promise<AggregatedCycleRow[]> => {
        const { statuses } = params;
        const rows = await this.aggregateOwn({
            ...params,
            statuses: CycleTransferStatusPolicy.expandFilter(statuses),
        });

        const transferred = rows.filter((row) => row.status === "TRANSFERRED");
        if (transferred.length === 0) {
            return rows;
        }

        const destinations = await this.findDestinationCycles(params, transferred, [
            ...path,
            params.balanceId,
        ]);
        const resolved = rows.map((row) => {
            if (row.status !== "TRANSFERRED") return row;
            const status = CycleTransferStatusPolicy.resolve(
                destinations.get(civilKey(row.from)) ?? []
            );
            return { ...row, status, isOverdue: status === "OVERDUE" };
        });

        return statuses && statuses.length > 0
            ? resolved.filter((row) => statuses.includes(row.status))
            : resolved;
    }

    /** Ciclos que receberam a dívida, por início do ciclo de origem; `null` quando não há ciclo resolvido. */
    private findDestinationCycles = async (
        params: AggregateCyclesParams,
        origins: AggregatedCycleRow[],
        path: number[]
    ): Promise<Map<string, (AggregatedCycleRow | null)[]>> => {
        const { contextId, today } = params;
        const legs = await this.findDestinationLegs(params, origins);
        const balanceIds = [...new Set(legs.map((leg) => leg.balanceId))];
        const agreements = await this.db.agreement.findMany({
            where: {
                balanceId: { in: balanceIds.filter((id) => id !== null) },
                balance: { contextId },
            },
            include: { rules: true, balance: { select: { balanceType: true } } },
        });

        const result = new Map<string, (AggregatedCycleRow | null)[]>();
        const add = (leg: TransferDestinationLeg, cycle: AggregatedCycleRow | null) =>
            result.set(leg.originFrom, [...(result.get(leg.originFrom) ?? []), cycle]);

        for (const balanceId of balanceIds) {
            const ownLegs = legs.filter((leg) => leg.balanceId === balanceId);
            const agreement = agreements.find((a) => a.balanceId === balanceId);
            if (balanceId === null || !agreement || path.includes(balanceId)) {
                ownLegs.forEach((leg) => add(leg, null));
                continue;
            }

            const isOnce = agreement.frequency === "ONCE";
            const refs = ownLegs.map((leg) => leg.refDate).sort();
            // Contrato de ciclo único: qualquer competência pertence a ele.
            const horizon = isOnce
                ? { from: agreement.startsAt, to: agreement.startsAt }
                : {
                      from: civilToLocalMidnight(refs[0]),
                      to: civilToLocalMidnight(refs[refs.length - 1]),
                  };
            const holds = (from: string, to: string, ref: string) =>
                isOnce || (ref >= from && ref <= to);

            const windows = CycleWindowEngine.generateWindows({
                agreement,
                rules: agreement.rules,
                window: horizon,
                anchorMode: "OVERLAP",
            }).filter((w) => refs.some((ref) => holds(w.range.from, w.range.to, ref)));

            const cycles = await this.aggregateFollowingTransfers(
                {
                    balanceId,
                    contextId,
                    balanceType: agreement.balance.balanceType,
                    windows,
                    today,
                    isOnce,
                },
                path
            );
            ownLegs.forEach((leg) =>
                add(
                    leg,
                    cycles.find((c) => holds(civilKey(c.from), civilKey(c.to), leg.refDate)) ?? null
                )
            );
        }

        return result;
    }

    /** Contrapartidas das transferências que baixaram os ciclos de origem, no mesmo contexto. */
    private findDestinationLegs = async (
        params: AggregateCyclesParams,
        origins: AggregatedCycleRow[]
    ): Promise<TransferDestinationLeg[]> => {
        const { balanceId, contextId, balanceType, isOnce } = params;
        const polarity = balanceType === "RECEIVABLE" ? 1 : -1;
        const refDate = Prisma.sql`COALESCE(e."competanceDate", e."dueDate")::date`;
        const inWindow = isOnce
            ? Prisma.sql`TRUE`
            : Prisma.sql`${refDate} BETWEEN w.win_from AND w.win_to`;

        // LEFT JOIN no destino: contrapartida em outro contexto não é lida, mas também não some
        // (senão um ciclo com parte da dívida fora do contexto pareceria quitado).
        return this.db.$queryRaw<TransferDestinationLeg[]>(Prisma.sql`
            SELECT DISTINCT
                to_char(w.win_from, 'YYYY-MM-DD') AS "originFrom",
                dest.id AS "balanceId",
                to_char(${refDate}, 'YYYY-MM-DD') AS "refDate"
            FROM UNNEST(
                ${origins.map((o) => civilKey(o.from))}::date[],
                ${origins.map((o) => civilKey(o.to))}::date[]
            ) AS w(win_from, win_to)
            INNER JOIN "Balance" origin
                ON origin.id = ${balanceId}
               AND origin."contextId" = ${contextId}
            INNER JOIN "Movement" m
                ON m."balanceId" = origin.id
               AND (m.amount * ${polarity}) < 0
            -- Lançamento que conta: mesma definição de sumByBalance (domain/movements, DIR-DB-025).
            -- Conferida por tests/integration/ledger-consistency.integration.spec.ts.
            INNER JOIN "Entry" e
                ON e.id = m."entryId"
               AND e.type IN ('TRANSFER'::"EntryType", 'CLAIM_OPENING'::"EntryType")
               AND e."reversesEntryId" IS NULL
               AND NOT EXISTS (SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = e.id)
               AND ${inWindow}
            INNER JOIN "Movement" dm
                ON dm."entryId" = e.id
               AND dm."balanceId" <> origin.id
            LEFT JOIN "Balance" dest
                ON dest.id = dm."balanceId"
               AND dest."contextId" = ${contextId}
        `);
    }

    /** Agregação do próprio ciclo, sem olhar o destino das transferências. */
    private aggregateOwn = async (
        params: AggregateCyclesParams
    ): Promise<AggregatedCycleRow[]> => {
        const {
            balanceId,
            contextId,
            balanceType,
            windows,
            today,
            isOnce,
            includeProjected = true,
            includeUnrecorded = true,
            statuses,
        } = params;

        if (windows.length === 0) {
            return [];
        }

        // Polaridade unificada:
        // Em RECEIVABLE (+1), entradas que aumentam o direito são > 0 e baixas são < 0.
        // Em PAYABLE/CREDIT (-1), provisões/compras são < 0 no banco, então multiplicadas por -1 ficam > 0!
        const polarity: 1 | -1 = balanceType === "RECEIVABLE" ? 1 : -1;

        const isCommitment = balanceType === "PAYABLE" || balanceType === "RECEIVABLE";

        const froms = windows.map((w) => w.range.from);
        const tos = windows.map((w) => w.range.to);
        const dueDates = windows.map((w) => format(w.dueDate, "yyyy-MM-dd"));
        const closingDates = windows.map((w) =>
            w.closingDate ? format(w.closingDate, "yyyy-MM-dd") : null
        );
        const labels = windows.map((w) => w.label);
        const ruleIds = windows.map((w) => w.rule.id);

        // 1. Pré-filtro SQL (corta vigências antes do JOIN se houver filtro de status)
        const preFilterWhereSql = CycleStatusSqlBuilder.buildPreFilterWhere(statuses, {
            balanceId,
            contextId,
            polarity,
            today,
            isOnce,
            isCommitment,
        });

        // 2. Expressão CASE WHEN de inferência de status pós-soma
        const statusCaseWhenSql = CycleStatusSqlBuilder.buildStatusCaseWhen({ today, isOnce, isCommitment });

        // 3. Filtro final exato sobre o status inferido
        const finalStatusFilterSql =
            statuses && statuses.length > 0
                ? Prisma.sql`AND ec."status" IN (${Prisma.join(statuses)})`
                : Prisma.empty;

        const entryDateJoinCondition = isOnce
            ? Prisma.sql`TRUE`
            : Prisma.sql`COALESCE(e."competanceDate", e."dueDate")::date BETWEEN w.win_from AND w.win_to`;

        return this.db.$queryRaw<AggregatedCycleRow[]>(Prisma.sql`
            WITH input_windows AS (
                SELECT *
                FROM UNNEST(
                    ${froms}::date[],
                    ${tos}::date[],
                    ${dueDates}::date[],
                    ${closingDates}::date[],
                    ${labels}::text[],
                    ${ruleIds}::int[]
                ) AS t(win_from, win_to, due_date, closing_date, label, rule_id)
            ),

            -- Etapa A: Poda vigências incompatíveis antes do JOIN pesado
            candidate_windows AS (
                SELECT w.*
                FROM input_windows w
                INNER JOIN "Balance" b
                    ON b.id = ${balanceId}
                   AND b."contextId" = ${contextId}
                WHERE ${preFilterWhereSql}
            ),

            -- Etapa B: Soma movimentos já normalizados pela polaridade (m.amount * polarity)
            raw_aggregates AS (
                SELECT
                    w.win_from,
                    w.win_to,
                    w.due_date,
                    w.closing_date,
                    w.label,
                    w.rule_id,
                    COUNT(m.id)::int AS movements_count,

                    -- Há lançamento, e todos são dispensas: ajustes de valor zero (DIR-DB-046)
                    COALESCE(BOOL_AND(e.type = 'ADJUSTMENT'::"EntryType" AND m.amount = 0), false) AS only_waivers,

                    -- Classificação por perna: (m.amount * polaridade) > 0 AUMENTA o saldo do ciclo e < 0 o REDUZ.
                    -- Perna que aumenta é reconhecida (a dívida chegou), qualquer que seja o tipo do Entry;
                    -- perna que reduz é classificada pelo tipo (paga ou transferida).

                    -- Reconhecido: provisões, compras e ajustes, mais qualquer perna de liquidação,
                    -- transferência ou abertura que aumente o saldo (ex.: dívida transferida para o cartão)
                    GREATEST(0, COALESCE(SUM(m.amount * ${polarity}) FILTER (
                        WHERE e.type IN ('ACCRUAL'::"EntryType", 'ADJUSTMENT'::"EntryType", 'DIRECT'::"EntryType")
                           OR (
                                e.type IN (
                                    'CLAIM_OPENING'::"EntryType", 'TRANSFER'::"EntryType",
                                    'SETTLEMENT'::"EntryType", 'CLAIM_PAYMENT'::"EntryType", 'CLAIM_RECEIPT'::"EntryType"
                                )
                                AND (m.amount * ${polarity}) > 0
                           )
                    ), 0))::int AS recognized_amount,

                    -- Pago: pernas redutoras de liquidação, com o sinal invertido para positivo
                    GREATEST(0, COALESCE(SUM(-(m.amount * ${polarity})) FILTER (
                        WHERE e.type IN ('SETTLEMENT'::"EntryType", 'CLAIM_PAYMENT'::"EntryType", 'CLAIM_RECEIPT'::"EntryType")
                          AND (m.amount * ${polarity}) < 0
                    ), 0))::int AS paid_amount,

                    -- Transferido: pernas redutoras de cessão/renegociação que baixam o ciclo
                    GREATEST(0, COALESCE(SUM(-(m.amount * ${polarity})) FILTER (
                        WHERE e.type IN ('TRANSFER'::"EntryType", 'CLAIM_OPENING'::"EntryType")
                          AND (m.amount * ${polarity}) < 0
                    ), 0))::int AS transferred_amount,

                    -- Saldo líquido em aberto dos movimentos reais (soma com sinal, independe do tipo)
                    GREATEST(0, COALESCE(SUM(m.amount * ${polarity}), 0))::int AS net_open_amount,

                    MAX(e."dueDate"::date) FILTER (
                        WHERE e.type IN ('SETTLEMENT'::"EntryType", 'CLAIM_PAYMENT'::"EntryType", 'CLAIM_RECEIPT'::"EntryType")
                          AND (m.amount * ${polarity}) < 0
                    ) AS latest_settlement_date,

                    COALESCE(BOOL_OR((m.amount * ${polarity}) < 0) FILTER (
                        WHERE e.type IN ('SETTLEMENT'::"EntryType", 'CLAIM_PAYMENT'::"EntryType", 'CLAIM_RECEIPT'::"EntryType")
                    ), false) AS has_settlement_receipt,

                    -- Valor previsto do contrato no vencimento (cartão de crédito não tem)
                    CASE
                        WHEN ${balanceType}::"BalanceType" = 'CREDIT'::"BalanceType" THEN 0
                        ELSE COALESCE((
                            SELECT GREATEST(0, SUM(ae.amount))::int
                            FROM "AgreementAmountEntry" ae
                            INNER JOIN "Balance" b_ae ON b_ae.id = ae."agreementId"
                            WHERE ae."agreementId" = ${balanceId}
                              AND b_ae."contextId" = ${contextId}
                              AND ae."effectiveAt"::date <= w.due_date
                        ), 0)
                    END AS expected_amount

                FROM candidate_windows w
                LEFT JOIN (
                    "Movement" m
                    INNER JOIN "Balance" b_m
                        ON b_m.id = m."balanceId"
                       AND b_m."contextId" = ${contextId}
                    -- Lançamento que conta: mesma definição de sumByBalance (domain/movements, DIR-DB-025).
                    -- Conferida por tests/integration/ledger-consistency.integration.spec.ts.
                    INNER JOIN "Entry" e
                        ON e.id = m."entryId"
                       AND e."reversesEntryId" IS NULL
                       AND NOT EXISTS (
                           SELECT 1 FROM "Entry" rev WHERE rev."reversesEntryId" = e.id
                       )
                ) ON m."balanceId" = ${balanceId}
                 AND ${entryDateJoinCondition}
                GROUP BY
                    w.win_from,
                    w.win_to,
                    w.due_date,
                    w.closing_date,
                    w.label,
                    w.rule_id
            ),

            -- Etapa C: Consolida total_amount e remaining_amount entre projetado vs consolidado
            normalized_cycles AS (
                SELECT
                    r.win_from,
                    r.win_to,
                    r.due_date,
                    r.closing_date,
                    r.label,
                    r.rule_id,
                    r.movements_count,
                    r.only_waivers,
                    (r.movements_count > 0) AS is_consolidated,
                    r.recognized_amount,
                    r.paid_amount,
                    r.transferred_amount,
                    r.latest_settlement_date,
                    r.has_settlement_receipt,
                    r.expected_amount,
                    -- Projeção só existe enquanto o vencimento não passou (ciclo futuro, em curso ou
                    -- fechado aguardando pagamento). Ciclo vencido mostra só o que foi registrado
                    -- (DIR-DOM-018 / DIR-DOM-036): sem lançamento, os valores são zero. O pontual não é
                    -- projeção: sem lançamento, deve o valor do contrato até ser pago (DEC-039).
                    CASE
                        WHEN r.movements_count = 0 AND (${isOnce} OR r.due_date >= ${today}::date) THEN r.expected_amount
                        WHEN r.movements_count = 0 THEN 0
                        ELSE r.net_open_amount
                    END::int AS remaining_amount,
                    CASE
                        WHEN r.movements_count = 0 AND (${isOnce} OR r.due_date >= ${today}::date) THEN r.expected_amount
                        WHEN r.movements_count = 0 THEN 0
                        WHEN r.recognized_amount > 0 THEN r.recognized_amount
                        ELSE r.paid_amount
                    END::int AS total_amount
                FROM raw_aggregates r
            ),

            -- Etapa D: Carimba o status final pelo CASE WHEN do Registry
            evaluated_cycles AS (
                SELECT
                    c.win_from AS "from",
                    c.win_to AS "to",
                    c.due_date AS "dueDate",
                    c.closing_date AS "closingDate",
                    c.label,
                    c.rule_id AS "ruleId",
                    c.movements_count AS "movementsCount",
                    c.is_consolidated AS "isConsolidated",
                    c.recognized_amount AS "recognizedAmount",
                    c.paid_amount AS "paidAmount",
                    c.transferred_amount AS "transferredAmount",
                    c.remaining_amount AS "remainingAmount",
                    c.total_amount AS "totalAmount",
                    c.expected_amount AS "expectedAmount",
                    c.latest_settlement_date AS "settlementDate",
                    c.has_settlement_receipt AS "hasReceipt",
                    (c.remaining_amount > 0 AND c.due_date < ${today}::date) AS "isOverdue",
                    (${statusCaseWhenSql})::text AS "status"
                FROM normalized_cycles c
            )

            SELECT *
            FROM evaluated_cycles ec
            -- "Ocultar projetadas" esconde só ciclos com valor projetado; o não registrado é passado, não projeção.
            WHERE (${includeProjected} = true OR ${isOnce} OR ec."isConsolidated" = true OR ec."status" = 'UNRECORDED')
              AND (${includeUnrecorded} = true OR ec."status" <> 'UNRECORDED')
                ${finalStatusFilterSql}
            ORDER BY ec."dueDate" ASC, ec."from" ASC;
        `);
    }
}
