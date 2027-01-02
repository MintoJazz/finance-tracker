import type { WizardStep } from "@/components/wizard";
import { isCategoryRequired, type InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { classificationMobileSteps } from "@/domain/categories/ui/blocks/category-classification/generic-classification";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { createInstallmentMainStep } from "@/features/create-installment/blocks/installment-wizard/steps/main";
import {
  createInstallmentFirstInvoiceStep,
  createInstallmentPaymentStep,
  installmentBasicsStep,
  installmentDateStep,
  installmentCountStep,
  installmentAmountStep,
} from "@/features/create-installment/blocks/installment-wizard/steps/mobile";
import { createInstallmentReviewStep } from "@/features/create-installment/blocks/installment-wizard/steps/review";

/** Se a categoria é pedida no celular: sempre no cartão, e mês a mês só com a opção ligada. */
export const asksCategory = (data: Partial<InstallmentFormValues>): boolean => isCategoryRequired(data) || Boolean(data.hasCategory);

/** Mobile: um assunto por tela. O meio de pagamento vem antes do valor, e a categoria, depois do meio de pagamento, que diz se ela é exigida. */
export function buildInstallmentMobileSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [
    installmentBasicsStep,
    createInstallmentPaymentStep(options),
    installmentCountStep,
    installmentAmountStep,
    ...classificationMobileSteps<InstallmentFormValues>(options, translateIconSearchAction).map(
      (step): WizardStep<InstallmentFormValues> => ({ ...step, when: (data) => asksCategory(data) && (step.when?.(data) ?? true) }),
    ),
    installmentDateStep,
    createInstallmentFirstInvoiceStep(options),
    createInstallmentReviewStep(options),
  ];
}

/** Desktop: 1 passo; criar uma categoria é um painel por cima dele. */
export function buildInstallmentDesktopSteps(
  options: InstallmentFormOptions
): WizardStep<InstallmentFormValues>[] {
  return [createInstallmentMainStep(options)];
}
