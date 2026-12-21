import z from "zod";
import {
    CategoryClassificationBaseSchema,
    CategoryClassificationSchema,
    CategoryDraftSchema,
    CategoryStepSchema,
    NewCategoryStepSchema,
    NewSubcategoryStepSchema,
    SubcategoryStepSchema,
    createCategoryDraft,
    looseCategoryDrafts,
    refineClassification,
    type CategoryDraft,
} from "@/domain/categories/models/category-classification.schema";
import {
    RecurrenceFormBaseSchema as RecurrenceFieldsSchema,
    refineDeadlines,
} from "@/domain/recurrences/models/recurrence-form.schema";

export {
    RecurrenceFormDirectionSchema,
    RecurrenceFormFrequencySchema,
    RecurrenceDeadlinesBaseSchema,
    RecurrenceDeadlinesSchema,
    refineDeadlines,
    type RecurrenceFormFrequency,
} from "@/domain/recurrences/models/recurrence-form.schema";

export const RecurrenceCategoryDraftSchema = CategoryDraftSchema;
export type RecurrenceCategoryDraft = CategoryDraft;
export { createCategoryDraft, refineClassification };

export const RecurrenceFormBaseSchema = RecurrenceFieldsSchema.extend(CategoryClassificationBaseSchema.shape);

export type RecurrenceFormValues = z.infer<typeof RecurrenceFormBaseSchema>;

/** Campos de classificação (categoria/subcategoria). */
export const RecurrenceClassificationBaseSchema = CategoryClassificationBaseSchema;

export const RecurrenceClassificationSchema = CategoryClassificationSchema;

export const RecurrenceFormSchema = RecurrenceFormBaseSchema.superRefine(
    (data, ctx) => {
        refineDeadlines(data, ctx);
        refineClassification(data, ctx);
    }
);

/** Passo principal do desktop: tudo, exceto o nome dos rascunhos. */
export const RecurrenceMainStepSchema = RecurrenceFormBaseSchema.extend(
    looseCategoryDrafts
).superRefine((data, ctx) => {
    refineDeadlines(data, ctx);
    refineClassification(data, ctx);
});

export const RecurrenceCategoryStepSchema = CategoryStepSchema;
export const RecurrenceSubcategoryStepSchema = SubcategoryStepSchema;
export const RecurrenceNewCategoryStepSchema = NewCategoryStepSchema;
export const RecurrenceNewSubcategoryStepSchema = NewSubcategoryStepSchema;

export const CreateRecurrenceSchema = RecurrenceFormSchema;
export type CreateRecurrenceFormValues = RecurrenceFormValues;
