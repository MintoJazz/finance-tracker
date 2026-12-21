import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

/**
 * Fluxo exclusivo de Prazos — Mês a Mês: altera apenas o dia de vencimento das parcelas em aberto.
 * Não contém campos de valor nem quantidade de parcelas.
 */
export const AdjustMonthlyDueDaySchema = z.object({
    dueDay: z
        .number({ message: "Informe o dia de vencimento" })
        .int("O dia de vencimento deve ser inteiro")
        .min(1, "O dia deve estar entre 1 e 31")
        .max(31, "O dia deve estar entre 1 e 31"),
});

export type AdjustMonthlyDueDayValues = z.infer<
    typeof AdjustMonthlyDueDaySchema
>;

/** Entrada da action (formulário + id). */
export const AdjustInstallmentDeadlinesActionSchema = AdjustMonthlyDueDaySchema.extend({
    id: idSchema("Parcelamento inválido."),
});

export type AdjustInstallmentDeadlinesInput = z.infer<typeof AdjustInstallmentDeadlinesActionSchema>;

export interface AdjustInstallmentDeadlinesResult {
    id: number;
    dueDay: number;
    /** Data civil (`YYYY-MM-DD`) a partir da qual o novo dia de vencimento passa a vigorar. */
    effectiveFrom: string;
    affectedCount: number;
    newNextDueDate: string | null;
    newEndsAt: string | null;
}
