import z from "zod";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineClassification,
} from "@/domain/categories/models/category-classification.schema";
import {
    InstallmentFieldsSchema,
    MAX_INSTALLMENTS,
    MIN_INSTALLMENTS,
} from "@/domain/installments/models/installment-form.schema";

export { MAX_INSTALLMENTS, MIN_INSTALLMENTS };

export const InstallmentFormBaseSchema = InstallmentFieldsSchema.extend(
    CategoryClassificationBaseSchema.shape
);

export type InstallmentFormValues = z.infer<typeof InstallmentFormBaseSchema>;

type PaymentData = Pick<InstallmentFormValues, "type" | "cardId">;

export function refineInstallmentPayment(data: PaymentData, ctx: z.RefinementCtx) {
    if (data.type === "INVOICE" && data.cardId == null) {
        ctx.addIssue({
            code: "custom",
            path: ["cardId"],
            message: "Selecione o cartão da fatura",
        });
    }
}

export const InstallmentFormSchema = InstallmentFormBaseSchema.superRefine(
    (data, ctx) => {
        refineInstallmentPayment(data, ctx);
        refineClassification(data, ctx);
    }
);

/* ---------------------------- Passos do wizard ---------------------------- */

/** Desktop: tudo numa tela, exceto o nome dos rascunhos. */
export const InstallmentMainStepSchema = InstallmentFormBaseSchema.extend(
    looseCategoryDrafts
).superRefine((data, ctx) => {
    refineInstallmentPayment(data, ctx);
    refineClassification(data, ctx);
});

export const InstallmentBasicsStepSchema = InstallmentFormBaseSchema.pick({
    type: true,
    name: true,
});

export const InstallmentValuesStepSchema = InstallmentFormBaseSchema.pick({
    totalAmount: true,
    totalInstallments: true,
});

export const InstallmentDateStepSchema = InstallmentFormBaseSchema.pick({
    purchaseDate: true,
});

/** Passo dinâmico do cartão no mobile (exibido apenas quando `type` é `INVOICE`). */
export const InstallmentCardStepSchema = InstallmentFormBaseSchema.pick({
    cardId: true,
}).superRefine((data, ctx) => {
    if (data.cardId == null) {
        ctx.addIssue({
            code: "custom",
            path: ["cardId"],
            message: "Selecione o cartão da fatura",
        });
    }
});
