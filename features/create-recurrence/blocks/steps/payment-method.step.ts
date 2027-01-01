import type { WizardStep } from "@/components/wizard";
import { PaymentMethodStepSchema } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { createPaymentMethodField } from "@/features/create-recurrence/components/payment-method-field";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";

/** Só existe com a opção ligada. */
export const createRecurrencePaymentMethodStep = (accounts: readonly AccountOption[]): WizardStep<CreateRecurrenceFormValues> => ({
  id: "paymentMethod",
  title: "Meio de pagamento",
  when: ({ hasPaymentMethod }) => Boolean(hasPaymentMethod),
  schema: PaymentMethodStepSchema,
  fields: [createPaymentMethodField(accounts, "list")],
});
