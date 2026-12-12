import { z } from "zod";
import { SubcategoryOptionSchema } from "@/modules/categories/models/category.schema";
import { EntityOptionSchema } from "@/types/entity.types";

const DateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** INVOICE = parcelado na fatura do cartão; MONTHLY = pago mês a mês, fora de cartão. Derivado, nunca persistido. */
export const InstallmentTypeSchema = z.enum(["INVOICE", "MONTHLY"]);

export const InstallmentStatusSchema = z.enum(["ALL", "ACTIVE", "OVERDUE", "PAID"]);
export const InstallmentItemStatusSchema = z.enum(["ACTIVE", "OVERDUE", "PAID"]);

/** Como o parcelamento está (DIR-ARQ-015): linha da lista, gaveta e modais. Não tem página própria. */
export const InstallmentSummarySchema = EntityOptionSchema.extend({
    type: InstallmentTypeSchema,
    /** Valor total da compra, em centavos. */
    totalAmount: z.number().int().nonnegative(),
    /** Valor vigente da próxima parcela em aberto (ou da última, se quitado), em centavos. */
    installmentAmount: z.number().int().nonnegative(),
    totalInstallments: z.number().int().nonnegative(),
    paidInstallments: z.number().int().nonnegative(),
    /** Soma real das parcelas efetivamente pagas, em centavos. */
    paidAmount: z.number().int().nonnegative(),
    /** Parcelas imutáveis para edição (pagas no mês a mês; pagas ou fatura fechada no cartão). */
    consolidatedInstallments: z.number().int().nonnegative(),
    /** Soma real das parcelas consolidadas, em centavos. */
    consolidatedAmount: z.number().int().nonnegative(),
    purchaseDate: DateStringSchema.nullable(),
    /** Vencimento da próxima parcela (null quando quitado ou sem parcelas). */
    nextDueDate: DateStringSchema.nullable(),
    endsAt: DateStringSchema.nullable(),
    isOverdue: z.boolean(),
    isArchived: z.boolean().default(false),
    /** Referências (DIR-ARQ-016): cartão das faturas (nulo no mês a mês) e subcategoria. */
    card: EntityOptionSchema.nullable(),
    category: SubcategoryOptionSchema.nullable(),
});

export const InstallmentFiltersSchema = z.object({
    q: z.string().optional(),
    status: InstallmentStatusSchema.default("ALL"),
    type: InstallmentTypeSchema.optional(),
    cardId: z.number().int().positive().optional(),
});

export type InstallmentType = z.infer<typeof InstallmentTypeSchema>;
export type InstallmentStatus = z.infer<typeof InstallmentStatusSchema>;
export type InstallmentItemStatus = z.infer<typeof InstallmentItemStatusSchema>;
export type InstallmentSummary = z.infer<typeof InstallmentSummarySchema>;
export type InstallmentFilters = z.infer<typeof InstallmentFiltersSchema>;

/** Em fatura quando as parcelas caem num cartão de crédito; caso contrário, mês a mês. */
export function resolveInstallmentType(
    cardBalanceId: number | null | undefined
): InstallmentType {
    return cardBalanceId != null ? "INVOICE" : "MONTHLY";
}

export function isInstallmentPaid(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): boolean {
    return item.totalInstallments > 0 && item.paidInstallments >= item.totalInstallments;
}

export function getInstallmentStatus(
    item: Pick<
        InstallmentSummary,
        "paidInstallments" | "totalInstallments" | "isOverdue"
    >
): InstallmentItemStatus {
    // Atraso vence "quitado": totalmente faturado com fatura vencida e em aberto ainda é dívida.
    if (item.isOverdue) return "OVERDUE";
    if (isInstallmentPaid(item)) return "PAID";
    return "ACTIVE";
}

export function getRemainingInstallments(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): number {
    return Math.max(0, item.totalInstallments - item.paidInstallments);
}

/** Quantidade de parcelas ainda em aberto (mutáveis) respeitando a fronteira de consolidação. */
export function getOpenInstallmentsCount(
    item: Pick<InstallmentSummary, "consolidatedInstallments" | "totalInstallments">
): number {
    return Math.max(0, item.totalInstallments - item.consolidatedInstallments);
}

export function isFullyConsolidated(
    item: Pick<InstallmentSummary, "consolidatedInstallments" | "totalInstallments">
): boolean {
    return getOpenInstallmentsCount(item) === 0;
}

/** Saldo devedor exato em centavos: total menos o que já foi efetivamente pago. */
export function getRemainingAmount(
    item: Pick<InstallmentSummary, "totalAmount" | "paidAmount">
): number {
    return Math.max(0, item.totalAmount - item.paidAmount);
}

/** Progresso de 0 a 100. */
export function getInstallmentProgress(
    item: Pick<InstallmentSummary, "paidInstallments" | "totalInstallments">
): number {
    if (item.totalInstallments <= 0) return 0;
    return Math.min(
        100,
        Math.round((item.paidInstallments / item.totalInstallments) * 100)
    );
}
