import type { WizardStep } from "@/components/wizard";
import {
  InstallmentBasicsStepSchema,
  InstallmentPaymentStepSchema,
  InstallmentDateStepSchema,
  InstallmentValuesStepSchema,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import {
  createPaymentMethodListField,
  createNameField,
  dateField,
  totalAmountField,
  totalInstallmentsFieldWithHint,
} from "@/features/create-installment/components/form-fields";

type Step = WizardStep<InstallmentFormValues>;

export const installmentBasicsStep: Step = {
  id: "basics",
  title: "Nome",
  schema: InstallmentBasicsStepSchema,
  fields: [
    createNameField("Ex: iPhone, Geladeira...", "h-9 text-sm"),
  ],
};

export const installmentValuesStep: Step = {
  id: "values",
  title: "Valor & Parcelas",
  schema: InstallmentValuesStepSchema,
  fields: [totalAmountField, totalInstallmentsFieldWithHint],
};

export const installmentDateStep: Step = {
  id: "date",
  title: "Data",
  schema: InstallmentDateStepSchema,
  fields: [dateField],
};

/** Vem antes da data, porque é o meio que diz se a data é a da compra ou a do 1º vencimento. */
export function createInstallmentPaymentStep(
  options: InstallmentFormOptions
): Step {
  return {
    id: "paymentMethod",
    title: "Meio de pagamento",
    schema: InstallmentPaymentStepSchema,
    fields: [createPaymentMethodListField(options)],
  };
}
