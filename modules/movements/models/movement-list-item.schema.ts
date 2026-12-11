import { z } from "zod";
import type { Page } from "@/types/pagination.types";
import { MovementEntryTypeSchema } from "./movement-entry.schema";

/**
 * Contrato canônico do extrato (DIR-FE-022): o que um lançamento SIGNIFICA na perspectiva
 * da conta exibida, já resolvido no backend por um mapper de cada contexto (DIR-ARQ-013).
 *
 * É semântico, não visual: não carrega cor, ícone, rota nem prefixo de texto. A UI traduz
 * esses valores por mapas fixos, sem saber qual conta/contexto está exibindo (DIR-FE-021).
 */

/** Efeito do lançamento sobre o saldo (ou a dívida) da conta exibida. */
export const MovementEffectSchema = z.enum(["increase", "decrease"]);

/** Tipo da conta do outro lado do lançamento. */
export const MovementCounterpartAccountSchema = z.enum([
    "CATEGORY",
    "WALLET",
    "RESERVE",
    "CREDIT",
    "PAYABLE",
    "RECEIVABLE",
    "INSTALLMENT",
]);

/** Relação da contraparte com a conta exibida, na perspectiva dela. */
export const MovementCounterpartRelationSchema = z.enum([
    "to",         // destino de uma saída de custódia ("Para: ")
    "from",       // origem de uma entrada de custódia ("De: ")
    "paid-with",  // custódia que pagou uma dívida ("Pago com ")
    "invoice",    // fatura de cartão ("Fatura: ")
    "contract",   // conta a pagar/receber ou parcelamento ("Contrato: ")
]);

export const MovementCounterpartSchema = z.object({
    /** `null` quando o lançamento não tem contraparte (ajuste simples). */
    account: MovementCounterpartAccountSchema.nullable(),
    id: z.number().int().positive().nullable(),
    name: z.string().nullable(),
    /** Aparência cadastrada da conta (ícone/cor), quando houver. */
    appearance: z
        .object({ icon: z.string().nullable(), color: z.string().nullable() })
        .nullable(),
    /** `null` quando a contraparte é só classificação (categoria). */
    relation: MovementCounterpartRelationSchema.nullable(),
    /** Se faz sentido levar o usuário até a contraparte a partir desta conta. */
    navigable: z.boolean(),
});

export const MovementListItemSchema = z.object({
    id: z.number().int().positive(),
    entryId: z.number().int().positive(),
    /** Data civil do lançamento ("YYYY-MM-DD", DIR-ARQ-002). */
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    title: z.string().min(1),
    /** Natureza do lançamento já resolvida na perspectiva da conta. */
    kind: MovementEntryTypeSchema,
    /** Rótulo da natureza no vocabulário da conta (ex.: "Pagamento de fatura"). */
    typeLabel: z.string().min(1),
    effect: MovementEffectSchema,
    /** Se o efeito é favorável ao usuário (entrada na carteira, redução de dívida no cartão). */
    favorable: z.boolean(),
    /** Valor absoluto, em centavos. */
    amount: z.number().int().nonnegative(),
    isReversed: z.boolean(),
    counterpart: MovementCounterpartSchema,
});

/** Opção do filtro de tipos, com o rótulo da perspectiva da conta. */
export const MovementTypeOptionSchema = z.object({
    value: MovementEntryTypeSchema,
    label: z.string().min(1),
});

export type MovementEffect = z.infer<typeof MovementEffectSchema>;
export type MovementCounterpartAccount = z.infer<typeof MovementCounterpartAccountSchema>;
export type MovementCounterpartRelation = z.infer<typeof MovementCounterpartRelationSchema>;
export type MovementCounterpart = z.infer<typeof MovementCounterpartSchema>;
export type MovementListItem = z.infer<typeof MovementListItemSchema>;
export type MovementTypeOption = z.infer<typeof MovementTypeOptionSchema>;

/** Resultado da leitura de um extrato: a página e as opções de filtro daquela conta. */
export interface MovementStatement {
    page: Page<MovementListItem>;
    typeOptions: MovementTypeOption[];
}
