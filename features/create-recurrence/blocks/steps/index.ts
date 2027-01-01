import type { WizardStep } from "@/components/wizard";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import {
    createCategoryStep,
    createNewCategoryStep,
    createNewSubcategoryStep,
    createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { recurrenceBasicsStep } from "./basics.step";
import { recurrenceDeadlinesStep } from "./deadlines.step";
import { createRecurrenceMainStep } from "./main.step";
import { createRecurrencePaymentMethodStep } from "./payment-method.step";
import { createRecurrenceReviewStep } from "./review.step";
import { recurrenceValuesStep } from "./values.step";

type Step = WizardStep<CreateRecurrenceFormValues>;
const asStep = (step: unknown) => step as Step;

/** Mobile: um assunto por tela; criar categoria/subcategoria adiciona 3 passos cada (nome, cor, ícone). */
export function buildRecurrenceMobileSteps(options: OperationOptions, searchTokens: SearchTokens): Step[] {
    return [
        recurrenceBasicsStep,
        asStep(createCategoryStep(options, true)),
        ...createNewEntitySteps("category", options, searchTokens).map(asStep),
        asStep(createSubcategoryStep(options, true)),
        ...createNewEntitySteps("subcategory", options, searchTokens).map(asStep),
        recurrenceValuesStep,
        recurrenceDeadlinesStep,
        createRecurrencePaymentMethodStep(options.accounts),
        createRecurrenceReviewStep(options),
    ];
}

/** Desktop: 1 passo; criar categoria/subcategoria adiciona até 2 passos. */
export function buildRecurrenceDesktopSteps(options: OperationOptions, searchTokens: SearchTokens): Step[] {
    return [
        createRecurrenceMainStep(options),
        asStep(createNewCategoryStep(searchTokens)),
        asStep(createNewSubcategoryStep(options, searchTokens)),
    ];
}
