import { z } from "zod";
import { idSchema } from "@/lib/schemas/id.schema";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineClassification,
    refineNamedClassification,
} from "@/domain/categories/models/category-classification.schema";

/** Escopo da troca de categoria: apenas cauda em aberto (padrão) ou todo o parcelamento. */
export const InstallmentCategoryScopeSchema = z.enum(["OPEN_ONLY", "ALL"]);

export const ChangeInstallmentCategoryBaseSchema = z.object({
    ...CategoryClassificationBaseSchema.shape,
    scope: InstallmentCategoryScopeSchema.default("OPEN_ONLY"),
});

export const ChangeInstallmentCategorySchema =
    ChangeInstallmentCategoryBaseSchema.superRefine((data, ctx) => {
        refineClassification(data, ctx);
    });

/** Desktop: passo principal, com os nomes digitados nos campos. */
export const ChangeInstallmentCategoryMainStepSchema =
    ChangeInstallmentCategoryBaseSchema.extend(looseCategoryDrafts).superRefine(refineNamedClassification);

export type InstallmentCategoryScope = z.infer<
    typeof InstallmentCategoryScopeSchema
>;
export type ChangeInstallmentCategoryInput = z.input<
    typeof ChangeInstallmentCategoryBaseSchema
>;
export type ChangeInstallmentCategoryValues = z.infer<
    typeof ChangeInstallmentCategoryBaseSchema
>;

/** Entrada da action (formulário + id). */
export const ChangeInstallmentCategoryActionSchema = ChangeInstallmentCategoryBaseSchema.extend({
    id: idSchema("Parcelamento inválido."),
}).superRefine((data, ctx) => {
    refineClassification(data, ctx);
});

export type ChangeInstallmentCategoryActionInput = z.input<typeof ChangeInstallmentCategoryActionSchema>;
export type ChangeInstallmentCategoryInputValues = z.infer<typeof ChangeInstallmentCategoryActionSchema>;

export interface ChangeInstallmentCategoryResult {
    id: number;
    subcategoryId: number;
    scope: InstallmentCategoryScope;
    updatedEntriesCount: number;
}
