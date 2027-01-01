import type { FormFieldRow } from "@/types/form.types";
import type { WizardStep } from "@/components/wizard";
import { RecurrenceFormBaseSchema } from "@/domain/recurrences/models/recurrence-form.schema";
import { RecurrenceEditStepSchema, type EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { paymentMethodField } from "@/domain/operations/ui/components/payment-method-field";
import { createNameField, nameField } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { createClassificationRow } from "@/domain/categories/ui/blocks/category-classification/classification-fields";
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
      createClassificationRow(options, true) as unknown as FormFieldRow<EditRecurrenceFormValues>,
      editPaymentMethodField(options, direction, "compact"),
    ],
  };
}

export function buildRecurrenceEditDesktopSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens): Step[] {
  return [
    createRecurrenceEditMainStep(options, direction),
    asStep(createNewCategoryStep(searchTokens)),
    asStep(createNewSubcategoryStep(options, searchTokens)),
  ];
}

/** Mobile: nome → meio de pagamento → categoria → subcategoria (criar nova adiciona seus passos). */
export function buildRecurrenceEditMobileSteps(options: OperationOptions, direction: Direction, searchTokens: SearchTokens, submitText = "Salvar alterações"): Step[] {
  const steps: Step[] = [
    {
      id: "basics",
      title: "Nome",
      schema: recurrenceEditNameStepSchema,
      fields: [createNameField("Ex: Aluguel, Internet...", "h-9 text-sm") as unknown as FormFieldRow<EditRecurrenceFormValues>],
    },
    {
      id: "paymentMethod",
      title: "Meio de pagamento",
      schema: recurrenceEditPaymentStepSchema,
      fields: [editPaymentMethodField(options, direction, "list")],
    },
    asStep(createCategoryStep(options, true)),
    ...createNewEntitySteps("category", options, searchTokens).map(asStep),
    asStep(createSubcategoryStep(options, true)),
    ...createNewEntitySteps("subcategory", options, searchTokens).map(asStep),
  ];
  // O último passo possível é sempre o de subcategoria ou a criação dela
  const last = steps.length - 1;
  steps[last] = { ...steps[last], submitText };
  return steps;
}
