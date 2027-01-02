import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";

/** Fatura com uma parte do total que nenhum lançamento explica (`DIR-DOM-044`), em centavos. */
export const UnitemizedInvoiceSchema = z.object({
    from: CivilDateSchema,
    to: CivilDateSchema,
    amount: z.number().int().positive(),
});
export type UnitemizedInvoice = z.infer<typeof UnitemizedInvoiceSchema>;
