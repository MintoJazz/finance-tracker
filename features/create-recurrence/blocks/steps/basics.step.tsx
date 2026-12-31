import type { WizardStep } from "@/components/wizard";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { createNameField, natureField } from "@/domain/recurrences/ui/components/recurrence-form/fields";

/** Leva o meio de pagamento junto porque trocar para receita tira o cartão escolhido. */
export const recurrenceBasicsStepSchema = RecurrenceFormBaseSchema.pick({
  direction: true,
  name: true,
  paymentMethod: true,
});

export const recurrenceBasicsStep: WizardStep<CreateRecurrenceFormValues> = {
  id: "basics",
  title: "Tipo & Nome",
  schema: recurrenceBasicsStepSchema,
  fields: [
    natureField,
    createNameField("Ex: Aluguel, Internet...", "h-9 text-sm"),
  ],
};
