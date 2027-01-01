import { wizardOptionsField, type WizardStep } from "@/components/wizard";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { CATEGORY_OPTION, optionalClassificationMobileSteps, optionalClassificationRow, optionalNewCategoryDesktopSteps } from "@/domain/categories/ui/blocks/category-classification/optional-classification";
import { PAYMENT_METHOD_OPTION } from "@/domain/operations/ui/components/payment-method-option";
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
/** Cada passo só conhece os campos dele. */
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

/** Computador: tudo numa janela; a cor e o ícone do que se cria, quando pedidos, vêm em seguida. */
export function buildOneTimeDesktopSteps({ title, options, paid, isSettled }: OneTimeStepsInput, searchTokens: SearchTokens): Step[] {
    // Quitado, o meio de pagamento não muda mais.
    const optional = [wizardOptionsField([APPEARANCE_OPTION, CATEGORY_OPTION, ...(isSettled ? [] : [PAYMENT_METHOD_OPTION])]), optionalClassificationRow(options)];
    const account = { ...accountField(options.accounts, "grid"), hidden: ({ hasPaymentMethod }: EditOneTimeFormValues) => !hasPaymentMethod };
    const main = isSettled
        ? { description: SETTLED_HINT, schema: IdentityStepSchema, fields: [descriptionField, ...optional] }
        : {
              description: "Mude o que precisar e salve.",
              schema: fullStepSchema(paid),
              fields: [{ row: [descriptionField, dateField] }, ...optional, account, amountField(paid)],
          };
    return [
        asStep({ id: "main", title, ...main }),
        ...optionalNewCategoryDesktopSteps<EditOneTimeFormValues>(options, searchTokens),
    ];
}

/** Celular: um assunto por tela, na ordem da criação; a categoria e o meio de pagamento, só com a opção ligada. */
export function buildOneTimeMobileSteps({ title, options, paid, isSettled }: OneTimeStepsInput, searchTokens: SearchTokens): Step[] {
    const classification = optionalClassificationMobileSteps<EditOneTimeFormValues>(options, searchTokens);
    const description = asStep({ id: "description", title, schema: DescriptionStepSchema, fields: [isSettled ? { ...descriptionField, description: SETTLED_HINT } : descriptionField] });
    if (isSettled) return [description, ...classification];

    return [
        description,
        asStep({ id: "date", title: "Data", schema: DateStepSchema, fields: [dateField] }),
        ...classification,
        asStep({ id: "account", title: "Meio de Pagamento", when: ({ hasPaymentMethod }: Partial<EditOneTimeFormValues>) => Boolean(hasPaymentMethod), schema: AccountStepSchema, fields: [accountField(options.accounts, "carousel")] }),
        asStep({ id: "amount", title: "Valor", schema: amountStepSchema(paid), fields: [amountField(paid)] }),
    ];
}
