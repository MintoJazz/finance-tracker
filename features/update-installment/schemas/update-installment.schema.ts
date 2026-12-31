import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

/**
 * Edição cadastral do parcelamento: o nome e, no mês a mês, a carteira sugerida ao pagar.
 * O cartão de um parcelamento em fatura troca por "Trocar cartão", que move as parcelas.
 * Parcelamentos não possuem `BalanceAppearance` (ícone/cor são herdados da `CATEGORY`).
 */
export const UpdateInstallmentSchema = z.object({
    name: z
        .string({ message: "Informe o nome do parcelamento" })
        .trim()
        .min(1, "O nome do parcelamento é obrigatório")
        .max(100, "O nome deve ter no máximo 100 caracteres"),
    /** Opcionalmente sincroniza `Entry.description` nas parcelas existentes. */
    syncEntryDescriptions: z.boolean().default(true),
    /** Só no mês a mês. Ausente mantém a que está; `null` deixa sem carteira. */
    walletId: idSchema("Carteira inválida.").nullable().optional(),
});

export type UpdateInstallmentInput = z.input<typeof UpdateInstallmentSchema>;
export type UpdateInstallmentValues = z.infer<typeof UpdateInstallmentSchema>;

/** Entrada da action (formulário + id). */
export const UpdateInstallmentActionSchema = UpdateInstallmentSchema.extend({
    id: idSchema("Parcelamento inválido."),
});

export type UpdateInstallmentActionInput = z.input<typeof UpdateInstallmentActionSchema>;
export type UpdateInstallmentInputValues = z.infer<typeof UpdateInstallmentActionSchema>;

export interface UpdateInstallmentResult {
    id: number;
    name: string;
    updatedEntriesCount: number;
}
