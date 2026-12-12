import { z } from "zod";

export const MovementEntryTypeSchema = z.enum([
    "INCOME",        // Receita
    "EXPENSE",       // Despesa (carteira)
    "PURCHASE",      // Compra (cartão)
    "PROVISION",     // Provisão (contrato)
    "SETTLEMENT",    // Pagamento / Quitação
    "RECEIPT",       // Recebimento: quitação que entra na conta
    "TRANSFER",      // Transferência entre contas ou cessão de dívida
    "ADJUSTMENT",    // Ajuste
    "REVERSAL",      // Estorno
]);

export type MovementEntryType = z.infer<typeof MovementEntryTypeSchema>;

export const MovementEntryDirectionSchema = z.enum(["CREDIT", "DEBIT"]);
export type MovementEntryDirection = z.infer<typeof MovementEntryDirectionSchema>;

export const MovementEntryFiltersSchema = z.object({
    q: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    direction: MovementEntryDirectionSchema.optional(),
    types: z.array(MovementEntryTypeSchema).optional(),
    includeReversed: z.boolean().default(false),
});

export type MovementEntryFilters = z.infer<typeof MovementEntryFiltersSchema>;

export const PageRequestSchema = z.object({
    page: z.number().int().positive().optional().default(1),
    pageSize: z.number().int().positive().optional().default(10),
});

export const GetBalanceMovementEntriesDTOSchema = z.object({
    balanceId: z.number().int().positive("ID do saldo inválido"),
    pageRequest: PageRequestSchema.optional().default({ page: 1, pageSize: 10 }),
    filter: MovementEntryFiltersSchema.optional(),
});

export type GetBalanceMovementEntriesDTO = z.infer<
    typeof GetBalanceMovementEntriesDTOSchema
>;
