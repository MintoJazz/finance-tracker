import type { WizardStep } from "@/components/wizard";
import { refineAmount } from "@/domain/agreements/models/optional-amount.schema";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import {
  amountField,
  frequencyPillsField,
  startDateField,
} from "@/domain/recurrences/ui/components/recurrence-form/fields";

/**
 * Inclui os campos de prazo para que o ajuste automático ao trocar a frequência
 * (ex.: semanal usa 0–6) seja preservado ao avançar para o passo seguinte.
 */
export const recurrenceValuesStepSchema = RecurrenceFormBaseSchema.pick({
  hasAmount: true,
  amount: true,
  frequency: true,
  startDate: true,
  dueDay: true,
  closingDay: true,
  dueMonth: true,
  closingMonth: true,
}).superRefine(refineAmount);

export const recurrenceValuesStep: WizardStep<CreateRecurrenceFormValues> = {
  id: "values",
  title: "Valores & Período",
  schema: recurrenceValuesStepSchema,
  fields: [
    amountField,
    frequencyPillsField,
    { ...startDateField, label: "Data de início" },
  ],
};
