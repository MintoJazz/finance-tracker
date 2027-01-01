import type { WizardStep } from "@/components/wizard";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { StepDecl } from "@/domain/operations/core/flow";
import type { BasePart } from "@/domain/operations/core/intents";
import type { BaseEditSteps, SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationBaseView } from "@/domain/operations/ui/extension.types";
import { accountSteps } from "./account.step";
import { amountSteps } from "./amount.step";
import { classificationDesktopSteps, classificationSteps } from "./classification.step";
import { detailsSteps } from "./details.step";
import { FUNDING_STEP_ID, fundingSteps } from "./funding.step";
import { IDENTITY_STEP_ID, identitySteps } from "./identity.step";
import { natureSteps } from "./nature.step";
import { reviewSteps } from "./review.step";

const NATURE: StepDecl = { id: "nature", order: 1000 };
const REVIEW: StepDecl = { id: "review", order: 9000 };

/** No computador, o que é a operação numa tela e o meio de pagamento com o valor na outra. */
const DESKTOP_STEPS: readonly StepDecl[] = [NATURE, { id: IDENTITY_STEP_ID, order: 2000, covers: ["details", "classification"] }, { id: FUNDING_STEP_ID, order: 3000, covers: ["account", "amount"] }, REVIEW];

/** No celular, a mesma ordem, um assunto por tela. */
const MOBILE_STEPS: readonly StepDecl[] = [
    NATURE,
    { id: "details", order: 2000 },
    { id: "classification", order: 2500, part: "classification" },
    { id: "account", order: 3000, part: "account" },
    { id: "amount", order: 4000 },
    REVIEW,
];

/** O lançamento simples, a base que a anfitriã traz; as outras chegam pela rota. */
export const simpleBaseView: OperationBaseView<"SIMPLE"> = { key: "SIMPLE", steps: { desktop: DESKTOP_STEPS, mobile: MOBILE_STEPS } };

export type BaseStepContext = {
    viewport: "desktop" | "mobile";
    options: OperationOptions;
    searchTokens: SearchTokens;
    /** Partes da base que as intenções ativas substituem. */
    replaced: ReadonlySet<BasePart>;
    /** Uma intenção ativa deixa seguir sem escolher a conta. */
    optionalAccount: boolean;
    /** Uma intenção ativa mostra o próprio cartão no lugar do da base. */
    hidesBase: boolean;
    /** Mensagem da intenção ativa que não aceita data futura; `null` quando a data é livre. */
    futureRefusal: string | null;
    /** Onde a revisão edita o valor e a data de quem tem passo próprio. */
    editAt: BaseEditSteps;
    /** O passo onde um assunto é preenchido nesta base. */
    stepOf: (subject: string) => string;
    summaries: (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard[];
};

/** As telas de um passo base no viewport: uma ou mais, e o desktop e o mobile podem diferir. */
export function baseWizardSteps(stepId: string, { viewport, options, searchTokens, summaries, replaced, optionalAccount, hidesBase, editAt, futureRefusal, stepOf }: BaseStepContext): WizardStep<PartialOperationDraft>[] {
    const variant = viewport === "desktop" ? "grid" : "carousel";
    switch (stepId) {
        case "nature":
            return natureSteps(variant);
        case "details":
            return detailsSteps(!replaced.has("description"), futureRefusal);
        case "account":
            return accountSteps(options, variant, optionalAccount);
        case "amount":
            return amountSteps(options);
        case "classification":
            return viewport === "desktop" ? classificationDesktopSteps(options, searchTokens) : classificationSteps(options, searchTokens);
        case IDENTITY_STEP_ID:
            return identitySteps(options, searchTokens, !replaced.has("description"), futureRefusal, !replaced.has("classification"));
        case FUNDING_STEP_ID:
            return fundingSteps(options, optionalAccount);
        case "review":
            return reviewSteps({ options, summaries, replaced, editAt, hidesBase, stepOf });
        default:
            return [];
    }
}
