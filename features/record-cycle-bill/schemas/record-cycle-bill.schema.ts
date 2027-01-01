import { z } from "zod";
import {
    dropUnusedClassification,
    looseCategoryDrafts,
    OptionalClassificationBaseSchema,
    refineOptionalClassification,
    refineOptionalNamedClassification,
} from "@/domain/categories/models/category-classification.schema";
import { CycleRefSchema } from "@/domain/cycles/models/cycle-ref.schema";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

/** A recorrência e o início do ciclo, no endereço da tela. */
export const CycleBillParamsSchema = IdParamSchema.extend({ from: CivilDateSchema });

/** `hasCategory`: o acordo não tem categoria, e a escolhida aqui vale para ele. */
const CycleBillFormSchema = OptionalClassificationBaseSchema.extend({
    amount: z.number({ error: "Informe o valor da conta" }).int("O valor deve ser em centavos").positive("O valor deve ser maior que zero"),
});
export type CycleBillFormValues = z.infer<typeof CycleBillFormSchema>;

export const RecordCycleBillSchema = dropUnusedClassification(
    CycleBillFormSchema.extend({ cycle: CycleRefSchema }).superRefine(refineOptionalClassification),
);
export type RecordCycleBillInput = z.infer<typeof RecordCycleBillSchema>;

/** No celular, a tela do valor; a categoria tem as dela. */
export const AmountStepSchema = CycleBillFormSchema.pick({ amount: true });
/** No computador, tudo numa tela só. */
export const BillStepSchema = CycleBillFormSchema.extend(looseCategoryDrafts).superRefine(refineOptionalNamedClassification);
