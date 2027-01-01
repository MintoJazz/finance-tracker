import { z } from "zod";
import { PaymentMethodSchema } from "@/domain/agreements/models/payment-method.schema";
import type { SubcategoryOption } from "@/domain/categories/models/category.schema";
import { EntityOptionSchema } from "@/types/entity.types";

export const RecurrenceFrequencySchema = z.enum(["WEEKLY", "MONTHLY", "YEARLY"]);
export const RecurrenceStatusSchema = z.enum(["ALL", "ACTIVE", "OVERDUE", "INACTIVE"]);
export const RecurrenceItemStatusSchema = z.enum(["ACTIVE", "OVERDUE", "INACTIVE"]);
export const RecurrenceDerivedStatusSchema = RecurrenceItemStatusSchema;
export const RecurrenceDirectionSchema = z.enum(["CREDIT", "DEBIT"]);

/** Como a recorrência está (DIR-ARQ-015): linha da lista e gaveta. */
export const RecurrenceSummarySchema = EntityOptionSchema.extend({
    direction: RecurrenceDirectionSchema,
    frequency: RecurrenceFrequencySchema,
    interval: z.number().int().positive(),
    dueDay: z.number().int().min(0).max(31),
    dueMonth: z.number().int().min(1).max(12).nullable(),
    closingDay: z.number().int().min(0).max(31).nullable().optional(),
    closingMonth: z.number().int().min(1).max(12).nullable().optional(),
    /** Valor vigente; `null` quando não há um definido e cada pagamento o informa (`DEC-042`). */
    currentAmount: z.number().int().positive().nullable(),
    nextDueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
    isActive: z.boolean(),
    isOverdue: z.boolean(),
    /** Arquivada (Balance.removedAt != null). */
    isArchived: z.boolean().default(false),
    status: RecurrenceItemStatusSchema.optional(),
    /** Referência à subcategoria que classifica a recorrência (DIR-ARQ-016). */
    category: z.custom<SubcategoryOption>().nullable(),
    /** Carteira ou cartão por onde costuma ser paga; é sugestão, o que vale é cada pagamento (DIR-DB-050). */
    paymentMethod: PaymentMethodSchema.nullable(),
    startsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endsAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

export const RecurrenceFiltersSchema = z.object({
    q: z.string().optional(),
    direction: RecurrenceDirectionSchema.optional(),
    active: RecurrenceStatusSchema.default("ALL"),
    frequency: RecurrenceFrequencySchema.optional(),
    /** Lista somente as arquivadas (em vez de somente as não arquivadas). */
    archivedOnly: z.boolean().optional(),
});

export type RecurrenceFrequency = z.infer<typeof RecurrenceFrequencySchema>;
export type RecurrenceStatus = z.infer<typeof RecurrenceStatusSchema>;
export type RecurrenceItemStatus = z.infer<typeof RecurrenceItemStatusSchema>;
export type RecurrenceDerivedStatus = RecurrenceItemStatus;
export type RecurrenceDirection = z.infer<typeof RecurrenceDirectionSchema>;
export type RecurrenceSummary = z.infer<typeof RecurrenceSummarySchema>;

export type RecurrenceFilters = z.infer<typeof RecurrenceFiltersSchema>;
export type RecurrenceFiltersInput = z.input<typeof RecurrenceFiltersSchema>;

/** O que só a página da recorrência mostra, além do resumo (DIR-ARQ-015). Hoje nada. */
export const RecurrenceDetailsSchema = RecurrenceSummarySchema;
export type RecurrenceDetails = z.infer<typeof RecurrenceDetailsSchema>;

/** Situação gravada de uma recorrência, para quem vai escrever. */
export interface RecurrenceEntity {
    id: number;
    name: string;
    isArchived: boolean;
    isActive: boolean;
    direction: RecurrenceDirection;
}

export interface RecurrenceRef {
    id: number;
    name: string;
}
