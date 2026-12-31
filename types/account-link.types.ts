import { z } from "zod";
import { EntityOptionSchema } from "@/types/entity.types";

const civilDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data civil no formato YYYY-MM-DD");

/** Tipo de uma conta ligada a um lançamento ou a um ciclo. */
export const AccountTypeSchema = z.enum([
    "CATEGORY",
    "WALLET",
    "RESERVE",
    "CREDIT",
    "PAYABLE",
    "RECEIVABLE",
    "INSTALLMENT",
]);

export const LinkPeriodSchema = z.object({ from: civilDate, to: civilDate });

/**
 * Conta ligada a um item de contrato canônico (DIR-ARQ-016): lançamento ou ciclo.
 *
 * Traz só identidade. Não diz se há página nem qual é o endereço: isso é da UI (DIR-FE-024).
 */
export const AccountLinkSchema = z.object({
    type: AccountTypeSchema,
    /** Relação do ponto de vista do item aberto, resolvida pelo mapper ("Carteira de destino"). */
    label: z.string().min(1),
    target: EntityOptionSchema,
    /** Acordo de vencimento único, que não tem página própria. */
    isOneTime: z.boolean().optional(),
    /** Ciclo específico do destino (a fatura); `null` quando não se aplica ou não foi encontrado. */
    period: LinkPeriodSchema.nullable(),
});

export type AccountType = z.infer<typeof AccountTypeSchema>;
export type LinkPeriod = z.infer<typeof LinkPeriodSchema>;
export type AccountLink = z.infer<typeof AccountLinkSchema>;
