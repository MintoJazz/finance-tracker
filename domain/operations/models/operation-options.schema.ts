import { z } from "zod";
import { UnitemizedInvoiceSchema } from "@/domain/cycles/models/unitemized-invoice.schema";
import { EntityOptionSchema } from "@/types/entity.types";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { AccountKindSchema } from "./operation-draft.schema";

/** Conta que recebe o lançamento (carteira ou cartão): identidade, tipo e o que mostra no seletor. */
export const AccountOptionSchema = EntityOptionSchema.extend({
    kind: AccountKindSchema,
    subtitle: z.string(),
    /** Saldo da carteira ou limite disponível do cartão, em centavos. */
    balance: z.number().int(),
    /** No cartão, as faturas com valor não detalhado (`DIR-DOM-044`), quando a tela precisa delas. */
    unitemizedInvoices: z.array(UnitemizedInvoiceSchema).optional(),
});
export type AccountOption = z.infer<typeof AccountOptionSchema>;

/** O que o assistente precisa para abrir: as contas e as opções de classificação. */
export type OperationOptions = { accounts: AccountOption[] } & CategoryOptions;
