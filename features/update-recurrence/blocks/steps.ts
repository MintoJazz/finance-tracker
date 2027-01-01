import type { FormFieldItem, FormFieldRow } from "@/types/form.types";
import { wizardOptionsField, type WizardStep } from "@/components/wizard";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { RecurrenceEditStepSchema, type EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { PaymentMethodStepSchema } from "@/domain/agreements/models/payment-method.schema";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
import { paymentMethodField } from "@/domain/operations/ui/components/payment-method-field";
import { createNameField, nameField } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION, optionalClassificationMobileSteps, optionalClassificationRow, optionalNewCategoryDesktopSteps } from "@/domain/categories/ui/blocks/category-classification/optional-classification";

const recurrenceEditNameStepSchema = RecurrenceFormBaseSchema.pick({ name: true });

type Direction = RecurrenceSummary["direction"];

/** Receita só entra em carteira. */
const editPaymentMethodField = ({ accounts }: OperationOptions, direction: Direction, variant: "compact" | "list") =>
  paymentMethodField<EditRecurrenceFormValues>(
    direction === "CREDIT" ? accounts.filter(({ kind }) => kind === "WALLET") : accounts,
    {
      variant,
      label: variant === "compact" ? (direction === "CREDIT" ? "Carteira que recebe" : "Meio de pagamento") : undefined,
      description: "Vale para os próximos pagamentos; o que já foi pago não muda.",
    }
  );

type Step = WizardStep<EditRecurrenceFormValues>;

/** Desktop: nome, categoria/subcategoria e meio de pagamento numa tela só. */
export function createRecurrenceEditMainStep(options: OperationOptions, direction: Direction): Step {
  const paymentMethod: FormFieldItem<EditRecurrenceFormValues> = { ...editPaymentMethodField(options, direction, "compact"), hidden: ({ hasPaymentMethod }) => !hasPaymentMethod };
  return {
    id: "main",
    title: "Editar recorrência",
    description: "Mude o nome, a categoria padrão ou o meio de pagamento.",
    schema: RecurrenceEditStepSchema as unknown as Step["schema"],
    fields: [
      nameField as unknown as FormFieldRow<EditRecurrenceFormValues>,
      wizardOptionsField([APPEARANCE_OPTION, CATEGORY_OPTION, PAYMENT_METHOD_OPTION]),
      optionalClassificationRow(options),
      paymentMethod,
    ],
  };
}

export function buildRecurrenceEditDesktopSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens): Step[] {
  return [
    createRecurrenceEditMainStep(options, direction),
    ...optionalNewCategoryDesktopSteps<EditRecurrenceFormValues>(options, searchTokens),
  ];
}

/** Mobile: nome → categoria → subcategoria → meio de pagamento; depois do nome, só com a opção de cada um ligada. */
export function buildRecurrenceEditMobileSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens): Step[] {
  return [
    {
      id: "basics",
      title: "Nome",
      schema: recurrenceEditNameStepSchema,
      fields: [createNameField("Ex: Aluguel, Internet...", "h-9 text-sm") as unknown as FormFieldRow<EditRecurrenceFormValues>],
    },
    ...optionalClassificationMobileSteps<EditRecurrenceFormValues>(options, searchTokens),
    {
      id: "paymentMethod",
      title: "Meio de pagamento",
      when: ({ hasPaymentMethod }) => Boolean(hasPaymentMethod),
      schema: PaymentMethodStepSchema,
      fields: [editPaymentMethodField(options, direction, "list")],
    },
  ];
}
