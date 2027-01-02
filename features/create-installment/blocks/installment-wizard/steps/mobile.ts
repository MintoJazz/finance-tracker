import type { WizardStep } from "@/components/wizard";
import {
  InstallmentBasicsStepSchema,
  InstallmentPaymentStepSchema,
  InstallmentDateStepSchema,
  InstallmentFirstInvoiceStepSchema,
  InstallmentValuesStepSchema,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { createFirstInvoiceListField } from "@/features/create-installment/blocks/first-invoice";
import {
  amountModeField,
  createPaymentMethodListField,
  createNameField,
  dateField,
  installmentAmountField,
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
  fields: [amountModeField, totalAmountField, installmentAmountField, totalInstallmentsFieldWithHint],
};

export const installmentDateStep: Step = {
  id: "date",
  title: "Data",
  schema: InstallmentDateStepSchema,
  fields: [dateField],
};

/** Só no cartão: a fatura da data da compra já vem marcada. */
export function createInstallmentFirstInvoiceStep(options: InstallmentFormOptions): Step {
  return {
    id: "firstInvoice",
    title: "Fatura da 1ª parcela",
    schema: InstallmentFirstInvoiceStepSchema,
    when: ({ paymentMethod }) => paymentMethod?.kind === "CREDIT",
    fields: [createFirstInvoiceListField(options)],
  };
}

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
