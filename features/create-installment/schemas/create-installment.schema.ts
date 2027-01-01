import z from "zod";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineClassification,
    refineNamedClassification,
} from "@/domain/categories/models/category-classification.schema";
import {
    InstallmentFieldsSchema,
} from "@/domain/installments/models/installment-form.schema";

export const InstallmentFormBaseSchema = InstallmentFieldsSchema.extend(
    CategoryClassificationBaseSchema.shape
);

export type InstallmentFormValues = z.infer<typeof InstallmentFormBaseSchema>;

export const InstallmentFormSchema = InstallmentFormBaseSchema.superRefine(refineClassification);

/* ---------------------------- Passos do wizard ---------------------------- */

/** Desktop: tudo numa tela, com os nomes digitados nos campos. */
export const InstallmentMainStepSchema = InstallmentFormBaseSchema.extend(
    looseCategoryDrafts
).superRefine(refineNamedClassification);

export const InstallmentBasicsStepSchema = InstallmentFormBaseSchema.pick({
    name: true,
});

export const InstallmentValuesStepSchema = InstallmentFormBaseSchema.pick({
    totalAmount: true,
    totalInstallments: true,
});

export const InstallmentDateStepSchema = InstallmentFormBaseSchema.pick({
    purchaseDate: true,
});

export const InstallmentPaymentStepSchema = InstallmentFormBaseSchema.pick({
    paymentMethod: true,
});

export interface CreateInstallmentResult {
    id: number;
    name: string;
}
