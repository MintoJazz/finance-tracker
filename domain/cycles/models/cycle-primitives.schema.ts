import { z } from "zod";

export const CycleRangeSchema = z
    .object({
        from: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inicial no formato YYYY-MM-DD"),
        to: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/, "Data final no formato YYYY-MM-DD"),
    })
    .refine((data) => data.from <= data.to, {
        message: "A data inicial (from) deve ser menor ou igual à data final (to)",
    });

export type CycleRange = z.infer<typeof CycleRangeSchema>;

export const CycleStatusSchema = z.enum([
    "PROJECTED",
    "OPEN",
    "PENDING",
    "PARTIAL",
    "OVERDUE",
    "PAID",
    "SETTLED",
    "TRANSFERRED",
    "UNRECORDED",
    /** Dispensado: a pessoa confirmou que não houve cobrança (DIR-DOM-042). */
    "WAIVED",
]);

export type CycleStatus = z.infer<typeof CycleStatusSchema>;

export const CycleFrequencySchema = z.enum(["ONCE", "WEEKLY", "MONTHLY", "YEARLY"]);

export type CycleFrequency = z.infer<typeof CycleFrequencySchema>;

/** Tipos de conta que um ciclo pode ter, espelho do enum do banco (o núcleo não importa o Prisma). */
export const CycleBalanceTypeSchema = z.enum([
    "WALLET",
    "CREDIT",
    "RESERVE",
    "CATEGORY",
    "PAYABLE",
    "RECEIVABLE",
    "INSTALLMENT",
]);

export type CycleBalanceType = z.infer<typeof CycleBalanceTypeSchema>;
