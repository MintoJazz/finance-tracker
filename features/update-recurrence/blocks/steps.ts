import type { FormField, FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { RecurrenceEditStepSchema, type EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { paymentMethodField } from "@/domain/operations/ui/components/payment-method-field";
import { createNameField, nameField } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createOptionalClassificationFields, onlyWithCategory } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import {
  createCategoryStep,
  createNewCategoryStep,
  createNewSubcategoryStep,
  createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";

const recurrenceEditNameStepSchema = RecurrenceFormBaseSchema.pick({ name: true });
const recurrenceEditPaymentStepSchema = RecurrenceFormBaseSchema.pick({ paymentMethod: true });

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
const asStep = (step: unknown) => step as Step;

/** Desktop: nome, categoria/subcategoria e meio de pagamento numa tela só. */
export function createRecurrenceEditMainStep(options: OperationOptions, direction: Direction): Step {
  return {
    id: "main",
    title: "Editar recorrência",
    description: "Mude o nome, a categoria padrão ou o meio de pagamento.",
    schema: RecurrenceEditStepSchema as unknown as Step["schema"],
    fields: [
      nameField as unknown as FormFieldRow<EditRecurrenceFormValues>,
      ...(createOptionalClassificationFields(options) as unknown as FormField<EditRecurrenceFormValues>[]),
      editPaymentMethodField(options, direction, "compact"),
    ],
  };
}

export function buildRecurrenceEditDesktopSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens): Step[] {
  return [
    createRecurrenceEditMainStep(options, direction),
    ...onlyWithCategory([createNewCategoryStep(searchTokens), createNewSubcategoryStep(options, searchTokens)]).map(asStep),
  ];
}

/** Mobile: nome → categoria → subcategoria (só com a opção ligada; criar nova adiciona seus passos) → meio de pagamento. */
export function buildRecurrenceEditMobileSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens, submitText = "Salvar alterações"): Step[] {
  return [
    {
      id: "basics",
      title: "Nome",
      schema: recurrenceEditNameStepSchema,
      fields: [createNameField("Ex: Aluguel, Internet...", "h-9 text-sm") as unknown as FormFieldRow<EditRecurrenceFormValues>],
    },
    ...onlyWithCategory([
      createCategoryStep(options),
      ...createNewEntitySteps("category", options, searchTokens),
      createSubcategoryStep(options),
      ...createNewEntitySteps("subcategory", options, searchTokens),
    ]).map(asStep),
    // Por último: é o único passo que sempre existe depois do nome.
    {
      id: "paymentMethod",
      title: "Meio de pagamento",
      schema: recurrenceEditPaymentStepSchema,
      fields: [editPaymentMethodField(options, direction, "list")],
      submitText,
    },
  ];
}
