import z from "zod";
import { PaymentMethodRefSchema } from "@/domain/agreements/models/payment-method.schema";
import { InstallmentValuesEditModeSchema } from "./installment-values-mode.schema";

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
    /** Qual dos dois valores foi digitado; o outro é ignorado (`resolveTotalAmount`). Sem ele, é o total. */
    amountMode: InstallmentValuesEditModeSchema.optional(),
    /** Valor total da compra, em centavos. */
    totalAmount: z
        .number({ message: "Informe o valor total" })
        .int("O valor deve ser em centavos")
        .nonnegative("O valor total deve ser maior que zero"),
    /** Valor de cada parcela, em centavos. */
    installmentAmount: z
        .number({ message: "Informe o valor da parcela" })
        .int("O valor deve ser em centavos")
        .nonnegative("O valor da parcela deve ser maior que zero")
        .optional(),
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
    /** Em fatura: a da 1ª parcela, quando não é a da data da compra. Só vale para o cartão em que foi escolhida. */
    firstInvoice: z
        .object({
            cardId: z.number().int().positive(),
            from: z.iso.date("Selecione uma fatura válida"),
            dueDate: z.iso.date("Selecione uma fatura válida"),
            label: z.string().min(1, "Selecione uma fatura válida"),
        })
        .nullable()
        .optional(),
});

type InstallmentFields = z.infer<typeof InstallmentFieldsSchema>;
export type FirstInvoice = NonNullable<InstallmentFields["firstInvoice"]>;

/** A fatura escolhida, se ainda é do cartão do formulário. */
export const firstInvoiceOf = ({ paymentMethod, firstInvoice }: Partial<Pick<InstallmentFields, "paymentMethod" | "firstInvoice">>): FirstInvoice | null =>
    paymentMethod?.kind === "CREDIT" && firstInvoice?.cardId === paymentMethod.id ? firstInvoice : null;
