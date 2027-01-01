import type { WizardStep } from "@/components/wizard";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import {
    createCategoryStep,
    createNewCategoryStep,
    createNewSubcategoryStep,
    createSubcategoryStep,
} from "@/domain/categories/ui/blocks/category-classification/classification-steps";
import { createOptionalClassificationFields, onlyWithCategory } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { createNewEntitySteps } from "@/domain/categories/ui/blocks/category-classification/new-entity-steps";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import {
    AccountStepSchema,
    amountStepSchema,
    DateStepSchema,
    DescriptionStepSchema,
    fullStepSchema,
    IdentityStepSchema,
    type EditOneTimeFormValues,
} from "../schemas/update-one-time.schema";
import { accountField, amountField, dateField, descriptionField } from "./fields";

type Step = WizardStep<EditOneTimeFormValues>;
/** Os passos de categoria só conhecem os campos deles, que este formulário também tem. */
const asStep = (step: unknown) => step as Step;

export interface OneTimeStepsInput {
    title: string;
    /** As contas já filtradas pelo que o acordo aceita. */
    options: OperationOptions;
    paid: number;
    isSettled: boolean;
}

export const SETTLED_HINT = "Para mudar a data ou o valor, desfaça primeiro o pagamento.";
export const SUBMIT_TEXT = "Salvar alterações";

/** Computador: tudo numa janela; criar uma categoria ou subcategoria abre a tela dela em seguida. */
export function buildOneTimeDesktopSteps({ title, options, paid, isSettled }: OneTimeStepsInput, searchTokens: SearchTokens): Step[] {
    const classification = createOptionalClassificationFields(options);
    const main = isSettled
        ? { description: SETTLED_HINT, schema: IdentityStepSchema, fields: [descriptionField, ...classification] }
        : {
              description: "Mude o que precisar e salve.",
              schema: fullStepSchema(paid),
              fields: [{ row: [descriptionField, dateField] }, ...classification, accountField(options.accounts, "grid"), amountField(paid)],
          };
    return [
        asStep({ id: "main", title, ...main }),
        ...onlyWithCategory([createNewCategoryStep(searchTokens), createNewSubcategoryStep(options, searchTokens)]).map(asStep),
    ];
}

/** Celular: um assunto por tela, na ordem da criação; a categoria, só com a opção ligada. */
export function buildOneTimeMobileSteps({ title, options, paid, isSettled }: OneTimeStepsInput, searchTokens: SearchTokens): Step[] {
    const classification = onlyWithCategory([
        createCategoryStep(options),
        ...createNewEntitySteps("category", options, searchTokens),
        createSubcategoryStep(options),
        ...createNewEntitySteps("subcategory", options, searchTokens),
    ]).map(asStep);
    const description = asStep({ id: "description", title, schema: DescriptionStepSchema, fields: [isSettled ? { ...descriptionField, description: SETTLED_HINT } : descriptionField] });
    if (isSettled) return [description, ...classification];

    return [
        description,
        asStep({ id: "date", title: "Data", schema: DateStepSchema, fields: [dateField] }),
        ...classification,
        asStep({ id: "account", title: "Meio de Pagamento", schema: AccountStepSchema, fields: [accountField(options.accounts, "carousel")] }),
        asStep({ id: "amount", title: "Valor", schema: amountStepSchema(paid), fields: [amountField(paid)], submitText: SUBMIT_TEXT }),
    ];
}
