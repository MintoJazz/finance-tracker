import type { WizardStep } from "@/components/wizard";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import {
  installmentCategoryStep,
  installmentNewCategoryStep,
  installmentNewEntitySteps,
  installmentNewSubcategoryStep,
  installmentSubcategoryStep,
} from "@/features/create-installment/blocks/installment-wizard/steps/classification";
import { createInstallmentMainStep } from "@/features/create-installment/blocks/installment-wizard/steps/main";
import {
  createInstallmentPaymentStep,
  installmentBasicsStep,
  installmentDateStep,
  installmentValuesStep,
} from "@/features/create-installment/blocks/installment-wizard/steps/mobile";
import { createInstallmentReviewStep } from "@/features/create-installment/blocks/installment-wizard/steps/review";

/** Mobile: um assunto por tela; criar categoria/subcategoria adiciona 3 passos cada. */
export function buildInstallmentMobileSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [
    installmentBasicsStep,
    installmentCategoryStep(options),
    ...installmentNewEntitySteps("category", options),
    installmentSubcategoryStep(options),
    ...installmentNewEntitySteps("subcategory", options),
    installmentValuesStep,
    createInstallmentPaymentStep(options),
    installmentDateStep,
    createInstallmentReviewStep(options),
  ];
}

/** Desktop: 1 passo; criar categoria/subcategoria adiciona até 2 passos. */
export function buildInstallmentDesktopSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [
    createInstallmentMainStep(options),
    installmentNewCategoryStep(),
    installmentNewSubcategoryStep(options),
  ];
}
