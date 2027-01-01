import { wizardOptionsField, type WizardStep } from "@/components/wizard";
import {
  InstallmentMainStepSchema,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { classificationRow } from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { ROW_CLASS } from "@/domain/installments/ui/components/form-grid";
import {
  createPaymentMethodField,
  dateField,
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
      nameField,
      valuesRow,
      createPaymentMethodField(options),
      dateField,
      classificationRow<InstallmentFormValues>(options, ROW_CLASS),
      wizardOptionsField([APPEARANCE_OPTION]),
    ],
  };
}
