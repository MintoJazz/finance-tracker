import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";

/** Troca de cartão: exclusivo para parcelamentos Em Fatura (`INVOICE`). */
export const ChangeInstallmentCardSchema = z.object({
    cardId: z
        .number({ message: "Selecione o novo cartão" })
        .int("Cartão inválido")
        .positive("Selecione o novo cartão"),
});

export type ChangeInstallmentCardValues = z.infer<
    typeof ChangeInstallmentCardSchema
>;

/** Entrada da action (formulário + id). */
export const ChangeInstallmentCardActionSchema = ChangeInstallmentCardSchema.extend({
    id: idSchema("Parcelamento inválido."),
});

export type ChangeInstallmentCardInput = z.infer<typeof ChangeInstallmentCardActionSchema>;

export interface ChangeInstallmentCardResult {
    id: number;
    cardId: number;
    updatedEntriesCount: number;
}
