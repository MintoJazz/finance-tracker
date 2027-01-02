import type { WizardStep } from "@/components/wizard";
import {
  InstallmentBasicsStepSchema,
  InstallmentPaymentStepSchema,
  InstallmentDateStepSchema,
  InstallmentFirstInvoiceStepSchema,
  InstallmentAmountStepSchema,
  InstallmentCountStepSchema,
  paymentMethodOf,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { createFirstInvoiceListField } from "@/features/create-installment/blocks/first-invoice";
import {
  createPaymentMethodListField,
  createNameField,
  dateField,
  amountStepFields,
  countStepFields,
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

export const installmentCountStep: Step = {
  id: "installments",
  title: "Parcelas",
  schema: InstallmentCountStepSchema,
  fields: countStepFields,
};

export const installmentAmountStep: Step = {
  id: "amount",
  title: "Valor",
  schema: InstallmentAmountStepSchema,
  fields: amountStepFields,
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
    when: (data) => paymentMethodOf(data)?.kind === "CREDIT",
    fields: [createFirstInvoiceListField(options)],
  };
}

/** Só existe com a opção ligada. Vem antes da data, porque é o meio que diz se a data é a da compra ou a do 1º vencimento. */
export function createInstallmentPaymentStep(
  options: InstallmentFormOptions
): Step {
  return {
    id: "paymentMethod",
    title: "Meio de pagamento",
    when: ({ hasPaymentMethod }) => Boolean(hasPaymentMethod),
    schema: InstallmentPaymentStepSchema,
    fields: [createPaymentMethodListField(options)],
  };
}
