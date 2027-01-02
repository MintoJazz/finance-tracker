import { prisma } from "@/lib/server/prisma";
import type { DbClient } from "@/lib/server/db-client";
import { Prisma } from "@/prisma/generated/prisma/client";
import type {
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    ChangeInstallmentCardRepositoryDTO,
    ChangeInstallmentCardRepositoryResult,
    ChangeInstallmentCategoryRepositoryDTO,
    ChangeInstallmentCategoryRepositoryResult,
    CreateInstallmentRepositoryDTO,
    InstallmentInvoiceWindow,
    InstallmentParcelRecord,
    InstallmentRecord,
    UpdateInstallmentNameRepositoryDTO,
    UpdateInstallmentNameRepositoryResult,
} from "@/domain/installments/models/installment-records";
import { InstallmentDomainError } from "@/domain/installments/core/installment-errors";
import type { InstallmentCardRecord } from "@/domain/installments/models/installment-records";
import {
    buildInstallmentAgreementCreate,
    buildInstallmentEntries,
    buildSingleInstallmentEntries,
    rewriteInstallmentEntryDescription,
} from "@/domain/installments/infra/mappers/installment-write.mapper";

export class InstallmentPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    create = async (
        data: CreateInstallmentRepositoryDTO
    ): Promise<{ id: number; name: string }> => {
        const name = data.name.trim();

        const balance = await this.db.balance.create({
            data: {
                contextId: data.contextId,
                name,
                balanceType: "INSTALLMENT",
                parentId: data.subcategoryId,
                agreement: { create: buildInstallmentAgreementCreate(data.schedule) },
            },
            select: { id: true, name: true },
        });

        // Mês a mês, a parcela é lançada ao pagar (`DEC-045`): só a fatura precisa dela desde a criação.
        if (data.type === "MONTHLY") return balance;
        if (data.subcategoryId === null) throw new InstallmentDomainError("Escolha a categoria do parcelamento no cartão.", "SUBCATEGORY_REQUIRED");

        const entries = buildInstallmentEntries({
            name,
            installmentId: balance.id,
            subcategoryId: data.subcategoryId,
            cardId: data.cardId,
            schedule: data.schedule,
        });

        // Um Entry por vez (cada um com seus Movements aninhados), na ordem das parcelas.
        for (const entry of entries) {
            await this.db.entry.create({
                data: {
                    description: entry.description,
                    type: entry.type,
                    dueDate: entry.dueDate,
                    competanceDate: entry.competanceDate,
                    movements: { create: entry.movements },
                },
                select: { id: true },
            });
        }

        return balance;
    }

    findCardById = async (
        contextId: number,
        cardId: number
    ): Promise<InstallmentCardRecord | null> => {
        const balance = await this.db.balance.findFirst({
            where: { id: cardId, contextId },
            select: { id: true, balanceType: true, removedAt: true },
        });
        if (!balance) return null;

        return {
            id: balance.id,
            balanceType: balance.balanceType,
            isArchived: balance.removedAt !== null,
        };
    }

    /** Se alguma das faturas tem pagamento que vale, mesmo em parte. */
    hasInvoicePayment = async (contextId: number, windows: InstallmentInvoiceWindow[]): Promise<boolean> => {
        if (windows.length === 0) return false;
        const payment = await this.db.movement.findFirst({
            where: {
                balance: { contextId },
                amount: { gt: 0 },
                OR: windows.map(({ cardId, from, to }) => {
                    const range = { gte: new Date(`${from}T00:00:00.000Z`), lte: new Date(`${to}T23:59:59.999Z`) };
                    return { balanceId: cardId, entry: { OR: [{ competanceDate: range }, { competanceDate: null, dueDate: range }] } };
                }),
                entry: { type: { in: ["SETTLEMENT", "CLAIM_PAYMENT"] }, reversesEntryId: null, reversedBy: { is: null } },
            },
            select: { id: true },
        });
        return payment !== null;
    }

    findByIdAndContextId = async (
        id: number,
        contextId: number
    ): Promise<InstallmentRecord | null> => {
        const balance = await this.db.balance.findFirst({
            where: { id, contextId, balanceType: "INSTALLMENT" },
            select: { id: true, name: true, parentId: true, removedAt: true },
        });
        if (!balance) return null;

        return {
            id: balance.id,
            name: balance.name,
            parentId: balance.parentId,
            isArchived: balance.removedAt !== null,
        };
    }

    listParcelsStatus = async (
        installmentId: number,
        contextId: number
    ): Promise<InstallmentParcelRecord[]> => {
        const rows = await this.db.$queryRaw<InstallmentParcelRecord[]>(Prisma.sql`
            WITH
            inst AS NOT MATERIALIZED (
              SELECT b.id AS "balanceId"
              FROM "Balance" b
              WHERE b.id = ${installmentId}
                AND b."contextId" = ${contextId}
                AND b."balanceType" = 'INSTALLMENT'
            ),
            acc AS NOT MATERIALIZED (
              SELECT i."balanceId",
                     e.id AS "accrualEntryId",
                     e."dueDate",
                     COALESCE(e."competanceDate", e."dueDate")::date AS ref,
                     (-m.amount) AS amount
              FROM inst i
              JOIN "Movement" m ON m."balanceId" = i."balanceId"
              JOIN "Entry" e    ON e.id = m."entryId" AND e.type = 'ACCRUAL'
              WHERE e."reversesEntryId" IS NULL
                AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
            ),
            xfer AS NOT MATERIALIZED (
              SELECT i."balanceId",
                     COALESCE(e."competanceDate", e."dueDate")::date AS ref,
                     MIN(e.id) AS "transferEntryId",
                     MIN(cm."balanceId") AS "cardId"
              FROM inst i
              JOIN "Movement" m  ON m."balanceId" = i."balanceId"
              JOIN "Entry" e     ON e.id = m."entryId" AND e.type = 'TRANSFER'
              JOIN "Movement" cm ON cm."entryId" = e.id
              JOIN "Balance" cb  ON cb.id = cm."balanceId" AND cb."balanceType" = 'CREDIT' AND cb."contextId" = ${contextId}
              WHERE e."reversesEntryId" IS NULL
                AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
              GROUP BY i."balanceId", COALESCE(e."competanceDate", e."dueDate")::date
            ),
            slot AS NOT MATERIALIZED (
              -- Mês a mês, a parcela existe pelo contrato: uma por mês, do início ao fim, com o valor que já valia na data
              -- original dela. Valor zero é parcela cancelada no meio do contrato. Em fatura, a parcela é só o lançamento.
              SELECT i."balanceId", d.ref, v.amount
              FROM inst i
              JOIN "Agreement" a ON a."balanceId" = i."balanceId"
              -- Série fixa pela estimativa de linhas do banco, como na vw_installment_summary.
              CROSS JOIN generate_series(0, 239) AS n
              CROSS JOIN LATERAL (SELECT (a."startsAt"::date + n * INTERVAL '1 month')::date AS ref) d
              CROSS JOIN LATERAL (
                SELECT COALESCE(SUM(ae.amount), 0)::int AS amount
                FROM "AgreementAmountEntry" ae
                WHERE ae."agreementId" = i."balanceId" AND ae."effectiveAt"::date <= d.ref
              ) v
              WHERE v.amount > 0
                AND n <= (EXTRACT(year FROM a."endsAt") - EXTRACT(year FROM a."startsAt")) * 12
                       + EXTRACT(month FROM a."endsAt") - EXTRACT(month FROM a."startsAt")
                AND NOT EXISTS (
                  SELECT 1 FROM "SettlementRule" sr
                  JOIN "Balance" sb ON sb.id = sr."destinationBalanceId" AND sb."balanceType" = 'CREDIT'
                  WHERE sr."agreementId" = i."balanceId")
                AND NOT EXISTS (SELECT 1 FROM xfer x WHERE x."balanceId" = i."balanceId")
            ),
            parcel AS NOT MATERIALIZED (
              SELECT a.*, s.amount AS "contractAmount"
              FROM acc a
              LEFT JOIN slot s ON s."balanceId" = a."balanceId" AND date_trunc('month', s.ref) = date_trunc('month', a.ref)
              UNION ALL
              SELECT s."balanceId", NULL, s.ref + INTERVAL '12 hours', s.ref, s.amount, s.amount
              FROM slot s
              WHERE NOT EXISTS (
                SELECT 1 FROM acc a
                WHERE a."balanceId" = s."balanceId" AND date_trunc('month', a.ref) = date_trunc('month', s.ref))
            ),
            part AS NOT MATERIALIZED (
              SELECT a.*, x."transferEntryId", x."cardId"
              FROM parcel a
              LEFT JOIN xfer x ON x."balanceId" = a."balanceId" AND x.ref = a.ref
            ),
            part_closing AS NOT MATERIALIZED (
              SELECT p.*,
                     cr."closingDay" AS "ruleClosingDay",
                     cr."dueDay" AS "ruleDueDay",
                     CASE
                       WHEN p."cardId" IS NOT NULL THEN COALESCE(cr."closingDay", cr."dueDay", 31)
                       ELSE cr."closingDay"
                     END AS "closeDay",
                     CASE
                       WHEN p."cardId" IS NOT NULL THEN
                         (date_trunc('month', p.ref)
                           + CASE WHEN EXTRACT(day FROM p.ref) <= COALESCE(cr."closingDay", cr."dueDay", 31)
                                  THEN INTERVAL '0 month' ELSE INTERVAL '1 month' END)::date
                       WHEN cr."closingDay" IS NOT NULL THEN
                         (date_trunc('month', p.ref)
                           + CASE WHEN EXTRACT(day FROM p.ref) <= cr."closingDay"
                                  THEN INTERVAL '0 month' ELSE INTERVAL '1 month' END)::date
                       ELSE date_trunc('month', p.ref)::date
                     END AS "closingMonth"
              FROM part p
              LEFT JOIN LATERAL (
                SELECT r."closingDay", r."dueDay"
                FROM "CycleRule" r
                WHERE r."agreementId" = COALESCE(p."cardId", p."balanceId")
                ORDER BY (r."effectiveFrom" <= p.ref) DESC,
                         CASE WHEN r."effectiveFrom" <= p.ref THEN r."effectiveFrom" END DESC NULLS LAST,
                         r."effectiveFrom" ASC
                LIMIT 1
              ) cr ON TRUE
            ),
            part_window AS NOT MATERIALIZED (
              SELECT pc.*,
                     CASE
                       WHEN pc."closeDay" IS NOT NULL THEN
                         (pc."closingMonth"
                           + (LEAST(pc."closeDay", EXTRACT(day FROM (pc."closingMonth" + INTERVAL '1 month - 1 day'))::int) - 1)
                             * INTERVAL '1 day')::date
                       ELSE (pc."closingMonth" + INTERVAL '1 month - 1 day')::date
                     END AS "winTo",
                     CASE
                       WHEN pc."closeDay" IS NOT NULL THEN
                         ((pc."closingMonth" - INTERVAL '1 month')
                           + (LEAST(pc."closeDay", EXTRACT(day FROM (pc."closingMonth" - INTERVAL '1 month' + INTERVAL '1 month - 1 day'))::int) - 1)
                             * INTERVAL '1 day' + INTERVAL '1 day')::date
                       ELSE pc."closingMonth"
                     END AS "winFrom",
                     CASE
                       WHEN pc."closeDay" IS NOT NULL AND pc."ruleDueDay" IS NOT NULL THEN
                         (pc."closingMonth"
                           + CASE WHEN pc."ruleDueDay" <= COALESCE(pc."ruleClosingDay", pc."ruleDueDay")
                                  THEN INTERVAL '1 month' ELSE INTERVAL '0 month' END)::date
                       ELSE pc."closingMonth"
                     END AS "dueMonth"
              FROM part_closing pc
            ),
            inv_saldo AS NOT MATERIALIZED (
              SELECT w."cardId", w."winFrom", w."winTo",
                     COALESCE(SUM(-m.amount), 0) AS saldo
              FROM (
                SELECT DISTINCT "cardId", "winFrom", "winTo" FROM part_window WHERE "cardId" IS NOT NULL
              ) w
              LEFT JOIN "Movement" m
                ON m."balanceId" = w."cardId"
               AND EXISTS (
                 SELECT 1 FROM "Entry" e
                 WHERE e.id = m."entryId"
                   AND e."reversesEntryId" IS NULL
                   AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = e.id)
                   AND COALESCE(e."competanceDate", e."dueDate")::date BETWEEN w."winFrom" AND w."winTo")
              GROUP BY w."cardId", w."winFrom", w."winTo"
            ),
            part_paid AS NOT MATERIALIZED (
              SELECT pw."accrualEntryId",
                     pw."transferEntryId",
                     pw.ref,
                     pw.amount,
                     pw."contractAmount",
                     pw."cardId",
                     pw."winTo",
                     pw."winFrom",
                     CASE
                       WHEN pw."ruleDueDay" IS NOT NULL THEN
                         (pw."dueMonth"
                           + (LEAST(pw."ruleDueDay", EXTRACT(day FROM (pw."dueMonth" + INTERVAL '1 month - 1 day'))::int) - 1)
                             * INTERVAL '1 day')::date
                       ELSE pw."dueDate"::date
                     END AS "effectiveDue",
                     CASE WHEN pw."cardId" IS NULL THEN COALESCE((
                       SELECT SUM(sm.amount)
                       FROM "Movement" sm
                       JOIN "Entry" s ON s.id = sm."entryId" AND s.type IN ('SETTLEMENT', 'CLAIM_PAYMENT')
                       WHERE sm."balanceId" = pw."balanceId"
                         AND sm.amount > 0
                         AND s."reversesEntryId" IS NULL
                         AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = s.id)
                         AND COALESCE(s."competanceDate", s."dueDate")::date BETWEEN pw."winFrom" AND pw."winTo"), 0)
                     ELSE 0 END AS "settled",
                     CASE
                       WHEN pw."cardId" IS NOT NULL THEN COALESCE((
                         SELECT s.saldo <= 0
                         FROM inv_saldo s
                         WHERE s."cardId" = pw."cardId" AND s."winFrom" = pw."winFrom" AND s."winTo" = pw."winTo"), false)
                       ELSE COALESCE((
                         SELECT SUM(sm.amount)
                         FROM "Movement" sm
                         JOIN "Entry" s ON s.id = sm."entryId" AND s.type IN ('SETTLEMENT', 'CLAIM_PAYMENT')
                         WHERE sm."balanceId" = pw."balanceId"
                           AND sm.amount > 0
                           AND s."reversesEntryId" IS NULL
                           AND NOT EXISTS (SELECT 1 FROM "Entry" r WHERE r."reversesEntryId" = s.id)
                           AND COALESCE(s."competanceDate", s."dueDate")::date BETWEEN pw."winFrom" AND pw."winTo"), 0) >= pw.amount
                     END AS "isPaid"
              FROM part_window pw
            )
            SELECT pp."accrualEntryId"::int AS "accrualEntryId",
                   pp."transferEntryId"::int AS "transferEntryId",
                   pp."cardId"::int AS "cardId",
                   to_char(pp.ref, 'YYYY-MM-DD') AS "refDate",
                   pp.amount::int AS amount,
                   pp."contractAmount"::int AS "contractAmount",
                   pp."isPaid" AS "isPaid",
                   to_char(pp."effectiveDue", 'YYYY-MM-DD') AS "dueDate",
                   to_char(pp."winFrom", 'YYYY-MM-DD') AS "windowFrom",
                   to_char(pp."winTo", 'YYYY-MM-DD') AS "windowTo",
                   LEAST(pp."settled", pp.amount)::int AS "settledAmount",
                   CASE
                     WHEN pp."cardId" IS NOT NULL THEN (pp."isPaid" OR pp."winTo" < CURRENT_DATE)
                     ELSE pp."isPaid"
                   END AS "isConsolidated"
            FROM part_paid pp
            ORDER BY pp.ref ASC, pp."accrualEntryId" ASC
        `);

        return rows;
    }

    updateName = async (
        data: UpdateInstallmentNameRepositoryDTO
    ): Promise<UpdateInstallmentNameRepositoryResult> => {
        const newName = data.newName.trim();

        const updatedBalance = await this.db.balance.update({
            where: {
                id_contextId_balanceType: {
                    id: data.id,
                    contextId: data.contextId,
                    balanceType: "INSTALLMENT",
                },
            },
            data: { name: newName },
            select: { id: true, name: true },
        });

        let updatedEntriesCount = 0;

        if (data.syncEntryDescriptions) {
            const entries = await this.db.entry.findMany({
                where: {
                    type: { in: ["ACCRUAL", "TRANSFER"] },
                    reversesEntryId: null,
                    reversedBy: { is: null },
                    movements: { some: { balanceId: data.id } },
                },
                select: { id: true, description: true },
            });

            for (const entry of entries) {
                const nextDescription = rewriteInstallmentEntryDescription(
                    entry.description,
                    data.oldName,
                    newName
                );
                if (nextDescription !== entry.description) {
                    await this.db.entry.update({
                        where: { id: entry.id },
                        data: { description: nextDescription },
                        select: { id: true },
                    });
                    updatedEntriesCount += 1;
                }
            }
        }

        return {
            id: updatedBalance.id,
            name: updatedBalance.name,
            updatedEntriesCount,
        };
    }

    changeCategory = async (
        data: ChangeInstallmentCategoryRepositoryDTO
    ): Promise<ChangeInstallmentCategoryRepositoryResult> => {
        await this.db.balance.update({
            where: {
                id_contextId_balanceType: {
                    id: data.id,
                    contextId: data.contextId,
                    balanceType: "INSTALLMENT",
                },
            },
            data: { parentId: data.subcategoryId },
            select: { id: true },
        });

        if (data.accrualEntryIds !== "ALL" && data.accrualEntryIds.length === 0) {
            return {
                id: data.id,
                subcategoryId: data.subcategoryId,
                updatedEntriesCount: 0,
            };
        }

        const result = await this.db.movement.updateMany({
            where: {
                balance: { balanceType: "CATEGORY" },
                entry: {
                    type: "ACCRUAL",
                    reversesEntryId: null,
                    reversedBy: { is: null },
                    movements: { some: { balanceId: data.id } },
                    ...(data.accrualEntryIds === "ALL"
                        ? {}
                        : { id: { in: data.accrualEntryIds } }),
                },
            },
            data: { balanceId: data.subcategoryId },
        });

        return {
            id: data.id,
            subcategoryId: data.subcategoryId,
            updatedEntriesCount: result.count,
        };
    }

    changeCard = async (
        data: ChangeInstallmentCardRepositoryDTO
    ): Promise<ChangeInstallmentCardRepositoryResult> => {
        if (data.transferEntryIds.length === 0) {
            return {
                id: data.id,
                cardId: data.cardId,
                updatedEntriesCount: 0,
            };
        }

        const transferEntries = await this.db.entry.findMany({
            where: {
                id: { in: data.transferEntryIds },
                type: "TRANSFER",
                reversesEntryId: null,
                reversedBy: { is: null },
                movements: {
                    some: {
                        balanceId: data.id,
                        balance: {
                            contextId: data.contextId,
                            balanceType: "INSTALLMENT",
                        },
                    },
                },
            },
            include: {
                movements: {
                    include: {
                        balance: {
                            select: { id: true, balanceType: true, contextId: true },
                        },
                    },
                },
            },
            orderBy: { id: "asc" },
        });

        let updatedEntriesCount = 0;

        for (const entry of transferEntries) {
            const creditLeg = entry.movements.find(
                (m) =>
                    m.balance.balanceType === "CREDIT" &&
                    m.balance.contextId === data.contextId
            );
            if (!creditLeg || creditLeg.balanceId === data.cardId) {
                continue;
            }

            // Estorno append-only do TRANSFER original (DIR-DB-029, DIR-DB-024, DIR-DB-025)
            await this.db.entry.create({
                data: {
                    description: `Estorno: ${entry.description}`,
                    type: "REVERSAL",
                    reversesEntryId: entry.id,
                    dueDate: entry.dueDate,
                    competanceDate: entry.competanceDate,
                    movements: {
                        create: entry.movements.map((m) => {
                            const reversedAmount = -m.amount;
                            return {
                                balanceId: m.balanceId,
                                amount: reversedAmount,
                                direction: reversedAmount > 0 ? "CREDIT" : "DEBIT",
                            };
                        }),
                    },
                },
                select: { id: true },
            });

            // Novo TRANSFER apontando a perna de crédito para o novo cartão (soma = 0)
            await this.db.entry.create({
                data: {
                    description: entry.description,
                    type: "TRANSFER",
                    dueDate: entry.dueDate,
                    competanceDate: entry.competanceDate,
                    movements: {
                        create: entry.movements.map((m) => ({
                            balanceId: m.id === creditLeg.id ? data.cardId : m.balanceId,
                            amount: m.amount,
                            direction: m.direction,
                        })),
                    },
                },
                select: { id: true },
            });

            updatedEntriesCount += 1;
        }

        return {
            id: data.id,
            cardId: data.cardId,
            updatedEntriesCount,
        };
    }

    adjustValues = async (
        data: AdjustInstallmentValuesRepositoryDTO
    ): Promise<AdjustInstallmentValuesRepositoryResult> => {
        const entryIdsToLoad = new Set<number>();
        for (const item of data.updates) {
            if (item.accrualEntryId != null) entryIdsToLoad.add(item.accrualEntryId);
            if (item.transferEntryId != null) entryIdsToLoad.add(item.transferEntryId);
        }
        for (const item of data.cancellations) {
            if (item.accrualEntryId != null) entryIdsToLoad.add(item.accrualEntryId);
            if (item.transferEntryId != null) entryIdsToLoad.add(item.transferEntryId);
        }

        const loadedEntries =
            entryIdsToLoad.size > 0
                ? await this.db.entry.findMany({
                      where: {
                          id: { in: [...entryIdsToLoad] },
                          type: { in: ["ACCRUAL", "TRANSFER"] },
                          reversesEntryId: null,
                          reversedBy: { is: null },
                          movements: {
                              some: {
                                  balanceId: data.id,
                                  balance: {
                                      contextId: data.contextId,
                                      balanceType: "INSTALLMENT",
                                  },
                              },
                          },
                      },
                      include: {
                          movements: {
                              include: {
                                  balance: {
                                      select: {
                                          id: true,
                                          balanceType: true,
                                          contextId: true,
                                      },
                                  },
                              },
                          },
                      },
                  })
                : [];

        const entryById = new Map(loadedEntries.map((entry) => [entry.id, entry]));

        const reverseEntry = async (
            entry: (typeof loadedEntries)[number]
        ): Promise<void> => {
            await this.db.entry.create({
                data: {
                    description: `Estorno: ${entry.description}`,
                    type: "REVERSAL",
                    reversesEntryId: entry.id,
                    dueDate: entry.dueDate,
                    competanceDate: entry.competanceDate,
                    movements: {
                        create: entry.movements.map((m) => {
                            const reversedAmount = -m.amount;
                            return {
                                balanceId: m.balanceId,
                                amount: reversedAmount,
                                direction: reversedAmount > 0 ? "CREDIT" : "DEBIT",
                            };
                        }),
                    },
                },
                select: { id: true },
            });
        };

        let updatedCount = 0;
        for (const item of data.updates) {
            // A parcela sem lançamento muda só no contrato.
            if (item.accrualEntryId === null) {
                updatedCount += 1;
                continue;
            }
            const accrualEntry = entryById.get(item.accrualEntryId);
            if (!accrualEntry) continue;

            const categoryLeg = accrualEntry.movements.find(
                (m) =>
                    m.balance.balanceType === "CATEGORY" &&
                    m.balance.contextId === data.contextId
            );
            const categoryBalanceId = categoryLeg?.balanceId ?? data.subcategoryId;
            if (categoryBalanceId == null) continue;

            // Estorno append-only do ACCRUAL original + novo ACCRUAL com novo valor (DIR-DB-029, DIR-DB-024)
            await reverseEntry(accrualEntry);
            await this.db.entry.create({
                data: {
                    description: item.description,
                    type: "ACCRUAL",
                    dueDate: accrualEntry.dueDate,
                    competanceDate: accrualEntry.competanceDate,
                    movements: {
                        create: [
                            {
                                balanceId: data.id,
                                amount: -item.newAmount,
                                direction: "DEBIT",
                            },
                            {
                                balanceId: categoryBalanceId,
                                amount: item.newAmount,
                                direction: "CREDIT",
                            },
                        ],
                    },
                },
                select: { id: true },
            });

            if (item.transferEntryId != null) {
                const transferEntry = entryById.get(item.transferEntryId);
                if (transferEntry) {
                    const creditLeg = transferEntry.movements.find(
                        (m) =>
                            m.balance.balanceType === "CREDIT" &&
                            m.balance.contextId === data.contextId
                    );
                    const creditBalanceId = creditLeg?.balanceId ?? data.cardId;
                    if (creditBalanceId != null) {
                        await reverseEntry(transferEntry);
                        await this.db.entry.create({
                            data: {
                                description: item.description,
                                type: "TRANSFER",
                                dueDate: transferEntry.dueDate,
                                competanceDate: transferEntry.competanceDate,
                                movements: {
                                    create: [
                                        {
                                            balanceId: data.id,
                                            amount: item.newAmount,
                                            direction: "CREDIT",
                                        },
                                        {
                                            balanceId: creditBalanceId,
                                            amount: -item.newAmount,
                                            direction: "DEBIT",
                                        },
                                    ],
                                },
                            },
                            select: { id: true },
                        });
                    }
                }
            }

            updatedCount += 1;
        }

        let cancelledCount = 0;
        for (const item of data.cancellations) {
            if (item.accrualEntryId === null) {
                cancelledCount += 1;
                continue;
            }
            const accrualEntry = entryById.get(item.accrualEntryId);
            if (!accrualEntry) continue;

            await reverseEntry(accrualEntry);

            if (item.transferEntryId != null) {
                const transferEntry = entryById.get(item.transferEntryId);
                if (transferEntry) {
                    await reverseEntry(transferEntry);
                }
            }

            cancelledCount += 1;
        }

        // Mês a mês, a parcela acrescentada também só é lançada ao pagar.
        let addedCount = data.cardId === null ? data.additions.length : 0;
        if (data.cardId !== null && data.subcategoryId !== null) {
            for (const item of data.additions) {
                const newEntries = buildSingleInstallmentEntries({
                    description: item.description,
                    date: item.date,
                    amount: item.amount,
                    installmentId: data.id,
                    subcategoryId: data.subcategoryId,
                    cardId: data.cardId,
                });

                for (const entry of newEntries) {
                    await this.db.entry.create({
                        data: {
                            description: entry.description,
                            type: entry.type,
                            dueDate: entry.dueDate,
                            competanceDate: entry.competanceDate,
                            movements: { create: entry.movements },
                        },
                        select: { id: true },
                    });
                }

                addedCount += 1;
            }
        }

        return {
            id: data.id,
            updatedCount,
            addedCount,
            cancelledCount,
        };
    }
}
