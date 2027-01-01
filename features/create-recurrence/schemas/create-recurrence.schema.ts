import z from "zod";
import { dropUnusedPaymentMethod } from "@/domain/agreements/models/payment-method.schema";
import {
    dropUnusedClassification,
    OptionalClassificationBaseSchema,
    looseCategoryDrafts,
    refineOptionalClassification,
    refineOptionalNamedClassification,
} from "@/domain/categories/models/category-classification.schema";
import { refineAmount } from "@/domain/agreements/models/optional-amount.schema";
import { RecurrenceFormBaseSchema, refineDeadlines, refinePaymentMethod } from "@/domain/recurrences/models/recurrence-form.schema";

export const CreateRecurrenceBaseSchema = RecurrenceFormBaseSchema.extend(OptionalClassificationBaseSchema.shape);

export type CreateRecurrenceFormValues = z.infer<typeof CreateRecurrenceBaseSchema>;

export const CreateRecurrenceSchema = dropUnusedPaymentMethod(
    dropUnusedClassification(
        CreateRecurrenceBaseSchema.superRefine((data, ctx) => {
            refineAmount(data, ctx);
            refineDeadlines(data, ctx);
            refinePaymentMethod(data, ctx);
            refineOptionalClassification(data, ctx);
        }),
    ),
);

/** Passo principal do desktop: tudo, com os nomes digitados nos campos. */
export const CreateRecurrenceMainStepSchema = CreateRecurrenceBaseSchema.extend(looseCategoryDrafts).superRefine(
    (data, ctx) => {
        refineAmount(data, ctx);
        refineDeadlines(data, ctx);
        refinePaymentMethod(data, ctx);
        refineOptionalNamedClassification(data, ctx);
    },
);
