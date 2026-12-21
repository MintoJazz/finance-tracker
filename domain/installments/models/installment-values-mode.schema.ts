import { z } from "zod";

/** Modo de edição ativa no formulário unificado de Valores e Parcelas. */
export const InstallmentValuesEditModeSchema = z.enum([
    "INSTALLMENT_AMOUNT",
    "TOTAL_AMOUNT",
]);

export type InstallmentValuesEditMode = z.infer<typeof InstallmentValuesEditModeSchema>;
