import type { WizardStep } from "@/components/wizard";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { classificationMobileSteps, newCategoryDesktopSteps } from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { createInstallmentMainStep } from "@/features/create-installment/blocks/installment-wizard/steps/main";
import {
  createInstallmentPaymentStep,
  installmentBasicsStep,
  installmentDateStep,
  installmentValuesStep,
} from "@/features/create-installment/blocks/installment-wizard/steps/mobile";
import { createInstallmentReviewStep } from "@/features/create-installment/blocks/installment-wizard/steps/review";

/** Mobile: um assunto por tela; a cor e o ícone do que se cria, só com a opção ligada. */
export function buildInstallmentMobileSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [
    installmentBasicsStep,
    ...classificationMobileSteps<InstallmentFormValues>(options, translateIconSearchAction),
    installmentValuesStep,
    createInstallmentPaymentStep(options),
    installmentDateStep,
    createInstallmentReviewStep(options),
  ];
}

/** Desktop: 1 passo; escolher a cor e o ícone do que se cria adiciona até 2. */
export function buildInstallmentDesktopSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [
    createInstallmentMainStep(options),
    ...newCategoryDesktopSteps<InstallmentFormValues>(options, translateIconSearchAction),
  ];
}
