import { format } from "date-fns";
import type {
    Balance as PrismaBalance,
    BalanceAppearance as PrismaBalanceAppearance,
    InstallmentSummaryView as PrismaInstallmentSummary,
} from "@/prisma/generated/prisma/client";
import { CategoryMapper } from "@/modules/categories/infra/mappers/category.mapper";
import {
    resolveInstallmentType,
    type InstallmentSummary,
} from "@/modules/installments/models/schemas/installment-item.schema";

export type InstallmentBalanceRecord = PrismaBalance & {
    appearance: PrismaBalanceAppearance | null;
    /** Categoria raiz, quando o registro é a subcategoria. */
    parent: (PrismaBalance & { appearance: PrismaBalanceAppearance | null }) | null;
};

export interface InstallmentMapperInput {
    summary: PrismaInstallmentSummary;
    /** Balance `INSTALLMENT` (nome). Parcelamentos não possuem BalanceAppearance próprio. */
    balance: PrismaBalance;
    card: InstallmentBalanceRecord | null;
    category: InstallmentBalanceRecord | null;
}

const toDay = (date: Date) => format(date, "yyyy-MM-dd");

export class InstallmentMapper {
    static toSummary({
        summary,
        balance,
        card,
        category,
    }: InstallmentMapperInput): InstallmentSummary {
        // Parcelamento é classificado numa subcategoria (DIR-DOM-007)
        const categoryOption =
            category?.parentId != null
                ? CategoryMapper.toSubcategoryOption({ ...category, parentId: category.parentId })
                : null;

        return {
            id: summary.balanceId,
            name: balance.name,
            type: resolveInstallmentType(summary.cardBalanceId),
            totalAmount: summary.totalAmount,
            installmentAmount: summary.installmentAmount,
            totalInstallments: summary.totalInstallments,
            paidInstallments: summary.paidInstallments,
            paidAmount: summary.paidAmount,
            consolidatedInstallments: summary.consolidatedInstallments,
            consolidatedAmount: summary.consolidatedAmount,
            purchaseDate: summary.firstDueDate ? toDay(summary.firstDueDate) : null,
            nextDueDate: summary.nextDueDate ? toDay(summary.nextDueDate) : null,
            endsAt: summary.endsAt ? toDay(summary.endsAt) : null,
            isOverdue: summary.isOverdue,
            isArchived: summary.removedAt != null,
            card: card
                ? {
                      id: card.id,
                      name: card.name,
                      icon: card.appearance?.icon ?? null,
                      color: card.appearance?.color ?? null,
                  }
                : null,
            category: categoryOption,
            // Aparência efetiva: a da categoria (DIR-ARQ-015)
            icon: categoryOption?.icon ?? null,
            color: categoryOption?.color ?? null,
        };
    }
}
