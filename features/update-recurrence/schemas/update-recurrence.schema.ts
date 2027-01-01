import z from "zod";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineOptionalClassification,
} from "@/domain/categories/models/category-classification.schema";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Edição: renomear, trocar a subcategoria padrão e o meio de pagamento sugerido. */
export const EditRecurrenceFormBaseSchema = RecurrenceFormBaseSchema.pick({ name: true, paymentMethod: true })
    .partial({ paymentMethod: true })
    .extend(CategoryClassificationBaseSchema.shape);

export type EditRecurrenceFormValues = z.infer<typeof EditRecurrenceFormBaseSchema>;

export const UpdateRecurrenceSchema = EditRecurrenceFormBaseSchema.extend({
    id: idSchema("Recorrência inválida"),
}).superRefine(refineOptionalClassification);

export type UpdateRecurrenceInput = z.infer<typeof UpdateRecurrenceSchema>;

/** Passo único do wizard: rascunhos sem exigir nome (validado no passo de criação). */
export const RecurrenceEditStepSchema = EditRecurrenceFormBaseSchema.extend(looseCategoryDrafts).superRefine(
    refineOptionalClassification,
);
