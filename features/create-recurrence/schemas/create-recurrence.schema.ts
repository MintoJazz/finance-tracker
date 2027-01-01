import z from "zod";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineOptionalClassification,
} from "@/domain/categories/models/category-classification.schema";
import { RecurrenceFormBaseSchema, refineDeadlines, refinePaymentMethod } from "@/domain/recurrences/models/recurrence-form.schema";

export const CreateRecurrenceBaseSchema = RecurrenceFormBaseSchema.extend(CategoryClassificationBaseSchema.shape);

export type CreateRecurrenceFormValues = z.infer<typeof CreateRecurrenceBaseSchema>;

export const CreateRecurrenceSchema = CreateRecurrenceBaseSchema.superRefine((data, ctx) => {
    refineDeadlines(data, ctx);
    refinePaymentMethod(data, ctx);
    refineOptionalClassification(data, ctx);
});

/** Passo principal do desktop: tudo, exceto o nome dos rascunhos. */
export const CreateRecurrenceMainStepSchema = CreateRecurrenceBaseSchema.extend(looseCategoryDrafts).superRefine(
    (data, ctx) => {
        refineDeadlines(data, ctx);
        refinePaymentMethod(data, ctx);
        refineOptionalClassification(data, ctx);
    },
);
