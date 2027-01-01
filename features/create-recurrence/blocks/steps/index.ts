import type { WizardStep } from "@/components/wizard";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { optionalClassificationMobileSteps } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import { recurrenceBasicsStep } from "./basics.step";
import { recurrenceDeadlinesStep } from "./deadlines.step";
import { createRecurrenceMainStep } from "./main.step";
import { createRecurrencePaymentMethodStep } from "./payment-method.step";
import { createRecurrenceReviewStep } from "./review.step";
import { recurrenceValuesStep } from "./values.step";

type Step = WizardStep<CreateRecurrenceFormValues>;

/** Mobile: um assunto por tela, e a categoria e o meio de pagamento só com a opção ligada; a cor e o ícone de uma categoria nova, com a deles. */
export function buildRecurrenceMobileSteps(options: OperationOptions, searchTokens: SearchTokens): Step[] {
    return [
        recurrenceBasicsStep,
        ...optionalClassificationMobileSteps<CreateRecurrenceFormValues>(options, searchTokens),
        recurrenceValuesStep,
        recurrenceDeadlinesStep,
        createRecurrencePaymentMethodStep(options.accounts),
        createRecurrenceReviewStep(options),
    ];
}

/** Desktop: 1 passo; criar uma categoria é um painel por cima dele. */
export function buildRecurrenceDesktopSteps(options: OperationOptions, searchTokens: SearchTokens): Step[] {
    return [createRecurrenceMainStep(options, searchTokens)];
}
