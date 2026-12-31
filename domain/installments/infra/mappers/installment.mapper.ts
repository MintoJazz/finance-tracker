import type {
    Balance as PrismaBalance,
    BalanceAppearance as PrismaBalanceAppearance,
    InstallmentSummaryView as PrismaInstallmentSummary,
} from "@/prisma/generated/prisma/client";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import type { PaymentMethod } from "@/domain/agreements/models/payment-method.schema";
import type { EntityOption } from "@/types/entity.types";
import { utcDateToCivil } from "@/lib/civil-date";
import { resolveInstallmentType } from "../../core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

export type InstallmentBalanceRecord = PrismaBalance & {
    appearance: PrismaBalanceAppearance | null;
    /** Categoria raiz, quando o registro é a subcategoria. */
    parent: (PrismaBalance & { appearance: PrismaBalanceAppearance | null }) | null;
};

export interface InstallmentMapperInput {
    summary: PrismaInstallmentSummary;
    /** Balance `INSTALLMENT` (nome). Parcelamentos não possuem BalanceAppearance próprio. */
    balance: PrismaBalance;
    /** Meio de pagamento declarado na regra de baixa. */
    paymentMethod: PaymentMethod | null;
    card: InstallmentBalanceRecord | null;
    category: InstallmentBalanceRecord | null;
}

const toEntityOption = ({ id, name, icon, color }: PaymentMethod): EntityOption => ({ id, name, icon, color });

export type ToSubcategoryOption = (
    raw: InstallmentBalanceRecord & { parentId: number }
) => SubcategoryOption;

export class InstallmentMapper {
    static toSummary(
        { summary, balance, paymentMethod, card, category }: InstallmentMapperInput,
        toSubcategoryOption: ToSubcategoryOption
    ): InstallmentSummary {
        // Parcelamento é classificado numa subcategoria (DIR-DOM-007)
        const categoryOption =
            category?.parentId != null
                ? toSubcategoryOption({ ...category, parentId: category.parentId })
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
            purchaseDate: summary.firstDueDate ? utcDateToCivil(summary.firstDueDate) : null,
            nextDueDate: summary.nextDueDate ? utcDateToCivil(summary.nextDueDate) : null,
            endsAt: summary.endsAt ? utcDateToCivil(summary.endsAt) : null,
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
            wallet: !card && paymentMethod?.kind === "WALLET" ? toEntityOption(paymentMethod) : null,
            category: categoryOption,
            // Aparência efetiva: a da categoria (DIR-ARQ-015)
            icon: categoryOption?.icon ?? null,
            color: categoryOption?.color ?? null,
        };
    }
}
