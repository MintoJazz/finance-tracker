import { z } from "zod";
import { CycleOptionSchema } from "@/domain/cycles/models/cycle-option.schema";
import { CycleStatusSchema } from "@/domain/cycles/models/cycle-primitives.schema";

export const CycleItemSchema = CycleOptionSchema.extend({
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
