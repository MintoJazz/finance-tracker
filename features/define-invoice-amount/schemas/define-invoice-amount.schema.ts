import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

/** O cartão e o início da fatura, no endereço da tela. */
export const InvoiceAmountParamsSchema = IdParamSchema.extend({ from: CivilDateSchema });

export const InvoiceRefSchema = z.object({ cardId: idSchema("Cartão inválido"), from: CivilDateSchema });
export type InvoiceRef = z.infer<typeof InvoiceRefSchema>;

export const InvoiceAmountFormSchema = z.object({
    amount: z.number({ error: "Informe o valor da fatura" }).int("O valor deve ser em centavos").positive("O valor deve ser maior que zero"),
});
export type InvoiceAmountFormValues = z.infer<typeof InvoiceAmountFormSchema>;

export const DefineInvoiceAmountSchema = InvoiceRefSchema.extend(InvoiceAmountFormSchema.shape);
export type DefineInvoiceAmountInput = z.infer<typeof DefineInvoiceAmountSchema>;
