import { createElement } from "react";
import type { WizardStep } from "@/components/wizard";
import {
  InstallmentMainStepSchema,
  type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { categorySelectField } from "@/domain/categories/ui/blocks/category-selection";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import {
  CategoryPlaceholder,
  createPaymentMethodSelectField,
  dateField,
  nameField,
} from "@/features/create-installment/components/form-fields";
import { valuesPanelField } from "@/features/create-installment/blocks/installment-values";
import { createInInvoiceTotalField } from "@/features/create-installment/blocks/in-invoice-total";
import { firstInvoiceSelectField } from "@/features/create-installment/blocks/first-invoice";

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
      valuesPanelField,
      createPaymentMethodSelectField(options),
      dateField,
      firstInvoiceSelectField,
      categorySelectField({ options, searchTokens: translateIconSearchAction, placeholder: createElement(CategoryPlaceholder) }),
      createInInvoiceTotalField(options),
    ],
  };
}
