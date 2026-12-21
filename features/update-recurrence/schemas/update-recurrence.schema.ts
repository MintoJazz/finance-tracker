import z from "zod";
import {
    CategoryClassificationBaseSchema,
    looseCategoryDrafts,
    refineClassification,
} from "@/domain/categories/models/category-classification.schema";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { idSchema } from "@/lib/schemas/id.schema";

/** Edição: renomear e trocar a subcategoria padrão da recorrência. */
export const EditRecurrenceFormBaseSchema = RecurrenceFormBaseSchema.pick({ name: true }).extend(
    CategoryClassificationBaseSchema.shape,
);

export type EditRecurrenceFormValues = z.infer<typeof EditRecurrenceFormBaseSchema>;

export const UpdateRecurrenceSchema = EditRecurrenceFormBaseSchema.extend({
    id: idSchema("Recorrência inválida"),
}).superRefine(refineClassification);

export type UpdateRecurrenceInput = z.infer<typeof UpdateRecurrenceSchema>;

/** Passo único do wizard: rascunhos sem exigir nome (validado no passo de criação). */
export const RecurrenceEditStepSchema = EditRecurrenceFormBaseSchema.extend(looseCategoryDrafts).superRefine(
    refineClassification,
);
