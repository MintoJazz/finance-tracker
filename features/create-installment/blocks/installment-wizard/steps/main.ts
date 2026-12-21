import type { WizardStep } from "@/components/wizard";
import {
  InstallmentMainStepSchema,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { installmentClassificationRow } from "@/features/create-installment/components/classification-fields";
import {
  compactTypeField,
  createPaymentRow,
  nameField,
  valuesRow,
} from "@/features/create-installment/components/form-fields";

/** Desktop: todos os campos do parcelamento numa tela só. */
export function createInstallmentMainStep(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues> {
  return {
    id: "main",
    title: "Novo Parcelamento",
    description:
      "Cadastre uma compra parcelada para acompanhar as parcelas e o que ainda falta pagar.",
    schema: InstallmentMainStepSchema,
    fields: [
      compactTypeField,
      nameField,
      valuesRow,
      createPaymentRow(options),
      installmentClassificationRow(options),
    ],
  };
}
