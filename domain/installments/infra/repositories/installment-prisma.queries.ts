import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import { getInstallmentStatus } from "@/domain/installments/core/installment-status";
import type { InstallmentFilters, InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    InstallmentMapper,
    type InstallmentBalanceRecord,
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

    listInstallmentsByContextId = async (
        contextId: number,
        filter?: InstallmentFilters
    ): Promise<InstallmentSummary[]> => {
        const summaries = await this.db.installmentSummaryView.findMany({
            where: {
                contextId,
                removedAt: null,
                ...(filter?.cardId ? { cardBalanceId: filter.cardId } : {}),
            },
        });

        const items = await this.hydrate(summaries);

        const term = filter?.q?.trim().toLowerCase();
        return items
            .filter((item) => !filter?.type || item.type === filter.type)
            .filter(
                (item) =>
                    !filter?.status ||
                    filter.status === "ALL" ||
                    getInstallmentStatus(item) === filter.status
            )
            .filter(
                (item) =>
                    !term ||
                    item.name.toLowerCase().includes(term) ||
                    item.category?.name.toLowerCase().includes(term)
            )
            .sort(
                (a, b) =>
                    (a.nextDueDate ?? "9999-12-31").localeCompare(
                        b.nextDueDate ?? "9999-12-31"
                    ) || a.name.localeCompare(b.name)
            );
    }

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
            },
        });
        const byId = new Map<number, InstallmentBalanceRecord>(
            balances.map((b) => [b.id, b])
        );

        return summaries.flatMap((summary) => {
            const balance = byId.get(summary.balanceId);
            if (!balance) return [];
            return [
                InstallmentMapper.toSummary({
                    summary,
                    balance,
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

