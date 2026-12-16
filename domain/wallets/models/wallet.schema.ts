import z from "zod";
import { EntityOptionSchema } from "@/types/entity.types";

export const WalletEntitySchema = z.object({
    id: z.number().int().positive(),
    name: z.string().min(1),
    contextId: z.number().int().positive(),
    isArchived: z.boolean(),
});

export type WalletEntity = z.infer<typeof WalletEntitySchema>;

/** Como a carteira está (DIR-ARQ-015): lista, gaveta e seletor que mostra saldo. */
export const WalletSummarySchema = EntityOptionSchema.extend({
    /** Saldo em centavos; pode ser negativo. */
    amount: z.number().int(),
    lastActivityAt: z.date().nullable(),
    isArchived: z.boolean(),
});

export type WalletSummary = z.infer<typeof WalletSummarySchema>;

export const WalletFormSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "O nome da carteira é obrigatório")
        .max(50, "O nome deve ter no máximo 50 caracteres"),
});

export type WalletFormValues = z.infer<typeof WalletFormSchema>;

export const CreateWalletSchema = WalletFormSchema;
export type CreateWalletFormValues = z.infer<typeof CreateWalletSchema>;

export const UpdateWalletSchema = z.object({
    id: z.number().int().positive("ID da carteira inválido"),
    name: z
        .string()
        .trim()
        .min(1, "O nome da carteira é obrigatório")
        .max(50, "O nome deve ter no máximo 50 caracteres"),
});

export type UpdateWalletInput = z.infer<typeof UpdateWalletSchema>;

export const ArchiveWalletSchema = z.object({
    id: z.number().int().positive("ID da carteira inválido"),
});

export type ArchiveWalletInput = z.infer<typeof ArchiveWalletSchema>;

export const RestoreWalletSchema = z.object({
    id: z.number().int().positive("ID da carteira inválido"),
});

export type RestoreWalletInput = z.infer<typeof RestoreWalletSchema>;