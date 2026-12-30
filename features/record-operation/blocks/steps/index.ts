import type { WizardStep } from "@/components/wizard";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import type { StepDecl } from "@/domain/operations/core/flow";
import type { BasePart } from "@/domain/operations/core/intents";
import type { BaseEditSteps, SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import { accountSteps } from "./account.step";
import { amountSteps } from "./amount.step";
import { classificationSteps } from "./classification.step";
import { detailsSteps } from "./details.step";
import { natureSteps } from "./nature.step";
import { reviewSteps } from "./review.step";

/** Os passos base, na ordem fixa em que a anfitriã os conhece. A natureza some quando a origem a trouxe. */
export const BASE_STEP_DECLS: readonly StepDecl[] = [
    { id: "nature", order: 1000 },
    { id: "details", order: 2000 },
    { id: "account", order: 3000, part: "account" },
    { id: "amount", order: 4000 },
    { id: "classification", order: 5000, part: "classification" },
    { id: "review", order: 9000 },
];

export const baseStepDeclsFor = (seed: OperationSeed): StepDecl[] => BASE_STEP_DECLS.filter((step) => step.id !== "nature" || !seed.nature);

export type BaseStepContext = {
    viewport: "desktop" | "mobile";
    options: OperationOptions;
    searchTokens: SearchTokens;
    /** Partes da base que as intenções ativas substituem. */
    replaced: ReadonlySet<BasePart>;
    /** Mensagem da intenção ativa que não aceita data futura; `null` quando a data é livre. */
    futureRefusal: string | null;
    /** Onde a revisão edita o valor e a data de quem tem passo próprio. */
    editAt: BaseEditSteps;
    summaries: (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard[];
};

/** As telas de um passo base no viewport: uma ou mais, e o desktop e o mobile podem diferir. */
export function baseWizardSteps(stepId: string, { viewport, options, searchTokens, summaries, replaced, editAt, futureRefusal }: BaseStepContext): WizardStep<PartialOperationDraft>[] {
    const variant = viewport === "desktop" ? "grid" : "carousel";
    switch (stepId) {
        case "nature":
            return natureSteps(variant);
        case "details":
            return detailsSteps(viewport, !replaced.has("description"), futureRefusal);
        case "account":
            return accountSteps(options, variant);
        case "amount":
            return amountSteps(options);
        case "classification":
            return classificationSteps(options, searchTokens, viewport);
        case "review":
            return reviewSteps({ options, summaries, replaced, editAt });
        default:
            return [];
    }
}
