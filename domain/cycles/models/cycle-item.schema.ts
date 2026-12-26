import { z } from "zod";
import { CycleStatusSchema } from "@/domain/cycles/models/cycle-primitives.schema";

export const CycleItemSchema = z.object({
    from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial no formato YYYY-MM-DD"),
    to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/, "Data final no formato YYYY-MM-DD"),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    label: z.string().min(1),
    status: CycleStatusSchema,
    totalAmount: z.number().int().nonnegative(),
    paidAmount: z.number().int().nonnegative().default(0),
    remainingAmount: z.number().int().nonnegative(),
    isOverdue: z.boolean().optional().default(false),

    agreementId: z.number().int().positive().optional(),

    // Alias compatível para referência de data civil (aponta para from)
    referenceDate: z.string().optional(),

    contractId: z.number().int().positive().optional(),
    balanceId: z.number().int().positive().optional(),
    balanceName: z.string().optional(),
    balanceType: z.enum(["CREDIT", "COMMITMENT", "PAYABLE", "RECEIVABLE"]).optional(),
    closingDate: z.string().nullable().optional(),
    movementsCount: z.number().int().nonnegative().default(0),
    settlementDate: z.string().nullable().optional(),
});

export type CycleItem = z.infer<typeof CycleItemSchema>;

export const CycleFiltersSchema = z.object({
    q: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    statuses: z.array(CycleStatusSchema).optional(),
});

export type CycleFilters = z.infer<typeof CycleFiltersSchema>;
