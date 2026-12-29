import { z } from "zod";
import { CycleStatusSchema } from "./cycle-primitives.schema";

/** Ciclo agregado do razão (datas como `Date`, meia-noite UTC das colunas `date`), antes de virar item de lista ou detalhe. */
export const AggregatedCycleRowSchema = z.object({
    from: z.date(),
    to: z.date(),
    dueDate: z.date(),
    closingDate: z.date().nullable(),
    label: z.string(),
    ruleId: z.number().int(),
    movementsCount: z.number().int(),
    isConsolidated: z.boolean(),
    recognizedAmount: z.number().int(),
    paidAmount: z.number().int(),
    transferredAmount: z.number().int(),
    remainingAmount: z.number().int(),
    totalAmount: z.number().int(),
    /** Valor previsto pelo contrato no vencimento, haja ou não lançamento; no cartão, zero (DIR-DB-019). */
    expectedAmount: z.number().int(),
    settlementDate: z.date().nullable(),
    hasReceipt: z.boolean(),
    isOverdue: z.boolean(),
    status: CycleStatusSchema,
});

export type AggregatedCycleRow = z.infer<typeof AggregatedCycleRowSchema>;
