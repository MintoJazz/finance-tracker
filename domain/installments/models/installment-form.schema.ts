import z from "zod";
import { PaymentMethodRefSchema } from "@/domain/agreements/models/payment-method.schema";

export const MIN_INSTALLMENTS = 2;
export const MAX_INSTALLMENTS = 120;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Campos do parcelamento; a classificação é composta pela feature de criação. */
export const InstallmentFieldsSchema = z.object({
    name: z
        .string({ message: "Informe o nome do parcelamento" })
        .trim()
        .min(1, "O nome do parcelamento é obrigatório")
        .max(100, "O nome deve ter no máximo 100 caracteres"),
    /** Valor total da compra, em centavos. */
    totalAmount: z
        .number({ message: "Informe o valor total" })
        .int("O valor deve ser em centavos")
        .positive("O valor total deve ser maior que zero"),
    totalInstallments: z
        .number({ message: "Informe o número de parcelas" })
        .int("O número de parcelas deve ser inteiro")
        .min(MIN_INSTALLMENTS, `Mínimo de ${MIN_INSTALLMENTS} parcelas`)
        .max(MAX_INSTALLMENTS, `Máximo de ${MAX_INSTALLMENTS} parcelas`),
    /** Em fatura: data da compra. Mês a mês: vencimento da 1ª parcela (YYYY-MM-DD). */
    purchaseDate: z
        .string({ message: "Informe a data" })
        .regex(ISO_DATE, "Informe uma data válida"),
    /** Por onde se paga: é daqui que sai o tipo do parcelamento (`installmentTypeFor`). */
    paymentMethod: PaymentMethodRefSchema.nullable(),
});
