import { toPaymentMethod } from "@/domain/agreements/core/payment-method";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { Prisma } from "@/prisma/generated/prisma/client";
import type { Page, PageRequest } from "@/types/pagination.types";
import type { InstallmentFilters, InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    InstallmentMapper,
    type ToSubcategoryOption,
} from "@/domain/installments/infra/mappers/installment.mapper";
import type { InstallmentParcelRecord } from "../../models/installment-records";

/** O que as consultas pedem de fora: a subcategoria é de `categories` (DIR-ARQ-024). */
export type InstallmentQueriesDeps = {
    toSubcategoryOption: ToSubcategoryOption;
};

type ListParcelsStatus = (installmentId: number, contextId: number) => Promise<InstallmentParcelRecord[]>;

export class InstallmentPrismaQueries {
    constructor(
        private readonly deps: InstallmentQueriesDeps & { listParcelsStatus: ListParcelsStatus },
        private readonly db: DbClient = prisma,
    ) {}

    /**
     * Página de parcelamentos não arquivados; filtro, ordenação e contagem são do banco (DIR-ARQ-001).
     * A situação compara colunas da view (pagas × total), o que o `where` do Prisma não faz.
     */
    listInstallments = async (
        contextId: number,
        pageRequest: PageRequest,
        filter?: InstallmentFilters
    ): Promise<Page<InstallmentSummary>> => {
        const page = Math.max(1, Math.floor(pageRequest.page) || 1);
        const pageSize = Math.max(1, Math.floor(pageRequest.pageSize) || 10);
        const where = this.buildWhere(contextId, filter);
        const from = Prisma.sql`
            FROM "vw_installment_summary" s
            JOIN "Balance" b ON b.id = s."balanceId" AND b."contextId" = ${contextId}
            LEFT JOIN "Balance" c ON c.id = s."categoryBalanceId" AND c."parentId" IS NOT NULL`;

        const [ids, [count], [unfiltered]] = await Promise.all([
            this.db.$queryRaw<{ balanceId: number }[]>(Prisma.sql`
                SELECT s."balanceId"::int AS "balanceId" ${from} ${where}
                ORDER BY s."nextDueDate" ASC NULLS LAST, b.name ASC, b.id ASC
                LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`),
            this.db.$queryRaw<{ total: number }[]>(Prisma.sql`SELECT COUNT(*)::int AS total ${from} ${where}`),
            this.db.$queryRaw<{ total: number }[]>(
                Prisma.sql`SELECT COUNT(*)::int AS total ${from} ${this.buildWhere(contextId)}`,
            ),
        ]);

        const order = ids.map((row) => row.balanceId);
        const rows = await this.db.installmentSummaryView.findMany({
            where: { contextId, balanceId: { in: order } },
        });
        rows.sort((a, b) => order.indexOf(a.balanceId) - order.indexOf(b.balanceId));

        return {
            data: await this.hydrate(rows),
            total: count.total,
            unfilteredTotal: unfiltered.total,
            pageIndex: page - 1,
            pageSize,
            pageCount: Math.ceil(count.total / pageSize),
        };
    };

    /** Arquivados que dá para trazer de volta: o encerrado sem nenhuma parcela fica de fora (`DIR-DOM-041`). */
    listArchivedInstallments = async (contextId: number): Promise<InstallmentSummary[]> => {
        const rows = await this.db.installmentSummaryView.findMany({
            where: { contextId, removedAt: { not: null }, totalInstallments: { gt: 0 } },
            orderBy: [{ removedAt: "desc" }, { balanceId: "desc" }],
        });
        return this.hydrate(rows);
    };

    private buildWhere = (contextId: number, filter?: InstallmentFilters) => {
        const paid = Prisma.sql`(s."totalInstallments" > 0 AND s."paidInstallments" >= s."totalInstallments")`;
        const conditions = [Prisma.sql`s."contextId" = ${contextId}`, Prisma.sql`s."removedAt" IS NULL`];

        if (filter?.cardId) conditions.push(Prisma.sql`s."cardBalanceId" = ${filter.cardId}`);
        if (filter?.type === "INVOICE") conditions.push(Prisma.sql`s."cardBalanceId" IS NOT NULL`);
        if (filter?.type === "MONTHLY") conditions.push(Prisma.sql`s."cardBalanceId" IS NULL`);
        // Mesma precedência de `getInstallmentStatus`: atraso vence quitado.
        if (filter?.status === "OVERDUE") conditions.push(Prisma.sql`s."isOverdue"`);
        if (filter?.status === "PAID") conditions.push(Prisma.sql`NOT s."isOverdue" AND ${paid}`);
        if (filter?.status === "ACTIVE") conditions.push(Prisma.sql`NOT s."isOverdue" AND NOT ${paid}`);

        const term = filter?.q?.trim();
        if (term) {
            const like = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
            conditions.push(Prisma.sql`(b.name ILIKE ${like} OR c.name ILIKE ${like})`);
        }

        return Prisma.sql`WHERE ${Prisma.join(conditions, " AND ")}`;
    };

    findInstallmentById = async (
        balanceId: number,
        contextId: number
    ): Promise<InstallmentSummary | null> => {
        const summary = await this.db.installmentSummaryView.findFirst({
            where: { balanceId, contextId },
        });
        if (!summary) return null;

        const [item] = await this.hydrate([summary]);
        return item ?? null;
    }

    listInstallmentParcels = async (balanceId: number, contextId: number) => {
        const parcels = await this.deps.listParcelsStatus(balanceId, contextId);
        const cardIds = [...new Set(parcels.flatMap((parcel) => (parcel.cardId !== null ? [parcel.cardId] : [])))];
        const cards = await this.db.balance.findMany({
            where: { id: { in: cardIds }, contextId },
            include: { appearance: true },
        });
        const byId = new Map(
            cards.map((card) => [
                card.id,
                { id: card.id, name: card.name, icon: card.appearance?.icon ?? null, color: card.appearance?.color ?? null },
            ])
        );

        return parcels.map((parcel) => ({
            ...parcel,
            card: parcel.cardId !== null ? (byId.get(parcel.cardId) ?? null) : null,
        }));
    }

    /** Junta nome/aparência do parcelamento, cartão e categoria (uma consulta para todos). */
    private hydrate = async (
        summaries: Awaited<
            ReturnType<typeof prisma.installmentSummaryView.findMany>
        >
    ): Promise<InstallmentSummary[]> => {
        if (summaries.length === 0) return [];

        const ids = new Set<number>();
        for (const s of summaries) {
            ids.add(s.balanceId);
            if (s.cardBalanceId != null) ids.add(s.cardBalanceId);
            if (s.categoryBalanceId != null) ids.add(s.categoryBalanceId);
        }

        const balances = await this.db.balance.findMany({
            where: { id: { in: [...ids] } },
            include: {
                appearance: true,
                parent: { include: { appearance: true } },
                // A versão vigente do meio de pagamento
                agreement: {
                    select: {
                        settlementRules: {
                            orderBy: { effectiveFrom: "desc" },
                            take: 1,
                            select: { destination: { include: { appearance: true } } },
                        },
                    },
                },
            },
        });
        const byId = new Map<number, (typeof balances)[number]>(
            balances.map((b) => [b.id, b])
        );

        return summaries.flatMap((summary) => {
            const balance = byId.get(summary.balanceId);
            if (!balance) return [];
            return [
                InstallmentMapper.toSummary({
                    summary,
                    balance,
                    paymentMethod: toPaymentMethod(balance.contextId, balance.agreement?.settlementRules[0]?.destination),
                    card:
                        summary.cardBalanceId != null
                            ? (byId.get(summary.cardBalanceId) ?? null)
                            : null,
                    category:
                        summary.categoryBalanceId != null
                            ? (byId.get(summary.categoryBalanceId) ?? null)
                            : null,
                }, this.deps.toSubcategoryOption),
            ];
        });
    }
}

