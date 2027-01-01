import z from "zod";
import { dropUnusedPaymentMethod, refineOptionalPaymentMethod } from "@/domain/agreements/models/payment-method.schema";
import {
    dropUnusedClassification,
    OptionalClassificationBaseSchema,
    looseCategoryDrafts,
    refineOptionalClassification,
    refineOptionalNamedClassification,
} from "@/domain/categories/models/category-classification.schema";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Edição: renomear, trocar a subcategoria padrão e o meio de pagamento sugerido. */
export const EditRecurrenceFormBaseSchema = RecurrenceFormBaseSchema.pick({ name: true, hasPaymentMethod: true, paymentMethod: true }).extend(
    OptionalClassificationBaseSchema.shape,
);

export type EditRecurrenceFormValues = z.infer<typeof EditRecurrenceFormBaseSchema>;

export const UpdateRecurrenceSchema = dropUnusedPaymentMethod(
    dropUnusedClassification(
        EditRecurrenceFormBaseSchema.extend({ id: idSchema("Recorrência inválida") }).superRefine((data, ctx) => {
            refineOptionalPaymentMethod(data, ctx);
            refineOptionalClassification(data, ctx);
        }),
    ),
);

export type UpdateRecurrenceInput = z.infer<typeof UpdateRecurrenceSchema>;

/** Passo único do computador: os nomes são digitados nos campos. */
export const RecurrenceEditStepSchema = EditRecurrenceFormBaseSchema.extend(looseCategoryDrafts).superRefine((data, ctx) => {
    refineOptionalPaymentMethod(data, ctx);
    refineOptionalNamedClassification(data, ctx);
});
