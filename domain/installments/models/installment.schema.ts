import { z } from "zod";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import { EntityOptionSchema } from "@/types/entity.types";

const DateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** INVOICE = parcelado na fatura do cartão; MONTHLY = pago mês a mês, fora de cartão. Derivado, nunca persistido. */
export const InstallmentTypeSchema = z.enum(["INVOICE", "MONTHLY"]);

export const InstallmentStatusSchema = z.enum(["ALL", "ACTIVE", "OVERDUE", "PAID"]);
export const InstallmentItemStatusSchema = z.enum(["ACTIVE", "OVERDUE", "PAID"]);

/** Como o parcelamento está (DIR-ARQ-015): linha da lista, gaveta, modais e perfil. */
export const InstallmentSummarySchema = EntityOptionSchema.extend({
    type: InstallmentTypeSchema,
    /** Valor total da compra, em centavos. */
    totalAmount: z.number().int().nonnegative(),
    /** Valor vigente da próxima parcela em aberto (ou da última, se quitado), em centavos. */
    installmentAmount: z.number().int().nonnegative(),
    totalInstallments: z.number().int().nonnegative(),
    paidInstallments: z.number().int().nonnegative(),
    /** O que já foi pago, em centavos: as parcelas pagas e, no mês a mês, também o que foi pago em parte. */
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
    /** Mês a mês: a carteira que vem marcada ao pagar cada parcela; nula em fatura ou sem escolha. */
    wallet: EntityOptionSchema.nullable(),
    category: z.custom<SubcategoryOption>().nullable(),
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
