import { z } from "zod";
import { AccountLinkSchema } from "@/types/account-link.types";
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
    /**
     * Contas do outro lado do lançamento, na ordem em que foram gravadas; a primeira identifica
     * o item na linha. Vazio em ajuste simples (DIR-ARQ-016).
     */
    links: z.array(AccountLinkSchema),
});

/** Opção do filtro de tipos, com o rótulo da perspectiva da conta. */
export const MovementTypeOptionSchema = z.object({
    value: MovementEntryTypeSchema,
    label: z.string().min(1),
});

export type MovementEffect = z.infer<typeof MovementEffectSchema>;
export type MovementListItem = z.infer<typeof MovementListItemSchema>;
export type MovementTypeOption = z.infer<typeof MovementTypeOptionSchema>;

/** Resultado da leitura de um extrato: a página e as opções de filtro daquela conta. */
export const MovementStatementSchema = z.object({
    page: z.object({
        data: z.array(MovementListItemSchema),
        total: z.number().int().nonnegative(),
        unfilteredTotal: z.number().int().nonnegative(),
        pageIndex: z.number().int().nonnegative(),
        pageSize: z.number().int().positive(),
        pageCount: z.number().int().positive(),
    }),
    typeOptions: z.array(MovementTypeOptionSchema),
});

export type MovementStatement = z.infer<typeof MovementStatementSchema>;
