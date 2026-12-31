import type { WizardStep } from "@/components/wizard";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { createPaymentMethodField } from "@/features/create-recurrence/components/payment-method-field";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";

export const recurrencePaymentMethodStepSchema = RecurrenceFormBaseSchema.pick({ paymentMethod: true });

export const createRecurrencePaymentMethodStep = (accounts: readonly AccountOption[]): WizardStep<CreateRecurrenceFormValues> => ({
  id: "paymentMethod",
  title: "Meio de pagamento",
  schema: recurrencePaymentMethodStepSchema,
  fields: [createPaymentMethodField(accounts, "list")],
});
