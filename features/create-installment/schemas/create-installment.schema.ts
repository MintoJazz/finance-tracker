import z from "zod";
import {
    CategoryClassificationBaseSchema,
    dropUnusedClassification,
    isClassificationEmpty,
    looseCategoryDrafts,
    refineClassification,
    refineNamedClassification,
} from "@/domain/categories/models/category-classification.schema";
import { resolveTotalAmount } from "@/domain/installments/core/installment-amount-mode";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import {
    InstallmentFieldsSchema,
} from "@/domain/installments/models/installment-form.schema";

export const InstallmentFormBaseSchema = InstallmentFieldsSchema.extend({
    ...CategoryClassificationBaseSchema.shape,
    /** Celular: a opção de já escolher a categoria. No computador o campo está sempre na tela, e ela não existe. */
    hasCategory: z.boolean().optional(),
});

export type InstallmentFormValues = z.infer<typeof InstallmentFormBaseSchema>;

type Values = Pick<InstallmentFormValues, "amountMode" | "totalAmount" | "installmentAmount" | "totalInstallments">;

/** Parcela de valor zero é uma parcela cancelada (`DEC-045`): nenhuma nasce assim. */
function refineParcelAmount(values: Values, ctx: z.RefinementCtx) {
    const total = resolveTotalAmount(values);
    if (values.amountMode === "INSTALLMENT_AMOUNT") {
        if (total === 0) ctx.addIssue({ code: "custom", path: ["installmentAmount"], message: "O valor da parcela deve ser maior que zero" });
    } else if (total === 0) {
        ctx.addIssue({ code: "custom", path: ["totalAmount"], message: "O valor total deve ser maior que zero" });
    } else if (total < values.totalInstallments) {
        ctx.addIssue({ code: "custom", path: ["totalAmount"], message: "Cada parcela precisa ter pelo menos um centavo" });
    }
}

/** No cartão a categoria é exigida; mês a mês, pode ficar para o primeiro pagamento, mas não escolhida pela metade. */
export const isCategoryRequired = ({ paymentMethod }: Partial<Pick<InstallmentFormValues, "paymentMethod">>): boolean => installmentTypeFor(paymentMethod) === "INVOICE";

const refineInstallment = (refineCategory: (data: InstallmentFormValues, ctx: z.RefinementCtx) => void) => (data: InstallmentFormValues, ctx: z.RefinementCtx) => {
    refineParcelAmount(data, ctx);
    if (isCategoryRequired(data) || !isClassificationEmpty(data)) refineCategory(data, ctx);
};

/** No cartão a opção desligada não vale: a categoria foi pedida assim mesmo. */
const ignoreOptionOnCard = (input: unknown) =>
    (input as Partial<InstallmentFormValues> | null)?.paymentMethod?.kind === "CREDIT" ? { ...(input as object), hasCategory: undefined } : input;

export const InstallmentFormSchema = z.preprocess(
    ignoreOptionOnCard,
    dropUnusedClassification(InstallmentFormBaseSchema.superRefine(refineInstallment(refineClassification))),
);

/* ---------------------------- Passos do wizard ---------------------------- */

/** Desktop: tudo numa tela, com os nomes digitados nos campos. */
export const InstallmentMainStepSchema = InstallmentFormBaseSchema.extend(
    looseCategoryDrafts
).superRefine(refineInstallment(refineNamedClassification));

export const InstallmentBasicsStepSchema = InstallmentFormBaseSchema.pick({
    name: true,
});

export const InstallmentValuesStepSchema = InstallmentFormBaseSchema.pick({
    amountMode: true,
    totalAmount: true,
    installmentAmount: true,
    totalInstallments: true,
}).superRefine(refineParcelAmount);

export const InstallmentDateStepSchema = InstallmentFormBaseSchema.pick({
    purchaseDate: true,
});

export const InstallmentPaymentStepSchema = InstallmentFormBaseSchema.pick({
    paymentMethod: true,
});

export const InstallmentFirstInvoiceStepSchema = InstallmentFormBaseSchema.pick({
    firstInvoice: true,
});

export interface CreateInstallmentResult {
    id: number;
    name: string;
}
