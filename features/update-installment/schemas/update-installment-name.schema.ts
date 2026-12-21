import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

/**
 * Edição cadastral do parcelamento: restrita exclusivamente ao Nome.
 * Parcelamentos não possuem `BalanceAppearance` (ícone/cor são herdados da `CATEGORY`).
 */
export const UpdateInstallmentNameSchema = z.object({
    name: z
        .string({ message: "Informe o nome do parcelamento" })
        .trim()
        .min(1, "O nome do parcelamento é obrigatório")
        .max(100, "O nome deve ter no máximo 100 caracteres"),
    /** Opcionalmente sincroniza `Entry.description` nas parcelas existentes. */
    syncEntryDescriptions: z.boolean().default(true),
});

export type UpdateInstallmentNameInput = z.input<typeof UpdateInstallmentNameSchema>;
export type UpdateInstallmentNameValues = z.infer<typeof UpdateInstallmentNameSchema>;

/** Entrada da action (formulário + id). */
export const UpdateInstallmentNameActionSchema = UpdateInstallmentNameSchema.extend({
    id: idSchema("Parcelamento inválido."),
});

export type UpdateInstallmentNameActionInput = z.input<typeof UpdateInstallmentNameActionSchema>;
export type UpdateInstallmentNameInputValues = z.infer<typeof UpdateInstallmentNameActionSchema>;

export interface UpdateInstallmentNameResult {
    id: number;
    name: string;
    updatedEntriesCount: number;
}
