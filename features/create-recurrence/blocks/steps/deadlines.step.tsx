import type { WizardStep } from "@/components/wizard";
import { RecurrenceDeadlinesSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { deadlineFields } from "@/domain/recurrences/ui/components/recurrence-form/fields";

export const recurrenceDeadlinesStep: WizardStep<CreateRecurrenceFormValues> = {
  id: "deadlines",
  title: "Prazos de Vencimento",
  schema: RecurrenceDeadlinesSchema,
  fields: deadlineFields,
};
