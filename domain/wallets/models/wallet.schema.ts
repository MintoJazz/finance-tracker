import z from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { EntityOptionSchema } from "@/types/entity.types";

export const WalletEntitySchema = z.object({
    id: idSchema(),
    name: z.string().min(1),
    contextId: idSchema(),
    isArchived: z.boolean(),
});

export type WalletEntity = z.infer<typeof WalletEntitySchema>;

/** O que uma escrita de carteira devolve. */
export const WalletRefSchema = WalletEntitySchema.pick({ id: true, name: true });

export type WalletRef = z.infer<typeof WalletRefSchema>;

/** Como a carteira está (DIR-ARQ-015): lista, gaveta e seletor que mostra saldo. */
export const WalletSummarySchema = EntityOptionSchema.extend({
    /** Saldo em centavos; pode ser negativo. */
    amount: z.number().int(),
    lastActivityAt: CivilDateSchema.nullable(),
    isArchived: z.boolean(),
});

export type WalletSummary = z.infer<typeof WalletSummarySchema>;

/** Campos editáveis, comuns aos formulários de criar e de editar. */
export const WalletFormSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "O nome da carteira é obrigatório")
        .max(50, "O nome deve ter no máximo 50 caracteres"),
});

export type WalletFormValues = z.infer<typeof WalletFormSchema>;

// Schemas por operação: saem daqui para `features/*/schemas/` na etapa 4.
export const CreateWalletSchema = WalletFormSchema;
export type CreateWalletFormValues = z.infer<typeof CreateWalletSchema>;

export const UpdateWalletSchema = WalletFormSchema.extend({ id: idSchema("ID da carteira inválido") });
export type UpdateWalletInput = z.infer<typeof UpdateWalletSchema>;

export const ArchiveWalletSchema = z.object({ id: idSchema("ID da carteira inválido") });
export type ArchiveWalletInput = z.infer<typeof ArchiveWalletSchema>;

export const RestoreWalletSchema = z.object({ id: idSchema("ID da carteira inválido") });
export type RestoreWalletInput = z.infer<typeof RestoreWalletSchema>;
