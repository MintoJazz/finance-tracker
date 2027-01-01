import type { WizardStep } from "@/components/wizard";
import type { StepDecl } from "@/domain/operations/core/flow";
import type { BasePart } from "@/domain/operations/core/intents";
import type { BaseEditSteps, SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationBaseView, OperationHeading, StepComponent, StepHost } from "@/domain/operations/ui/extension.types";
import { accountSteps } from "./account.step";
import { amountSteps } from "./amount.step";
import { classificationSteps } from "./classification.step";
import { dateSteps, descriptionSteps } from "./description-date.step";
import { detailsSteps } from "./details.step";
import { fundingSteps } from "./funding.step";
import { launchSteps } from "./launch.step";
import { natureSteps } from "./nature.step";
import { reviewSteps } from "./review.step";

/** No computador, três etapas: o que é, com que e quanto, e o resto. O que é adiado sai da segunda e vira linha opcional na última. */
const DESKTOP_STEPS: readonly StepDecl[] = [
    { id: "launch", order: 2000, parts: ["description"], covers: ["description"] },
    { id: "funding", order: 3000, parts: ["account", "amount"], covers: ["amount", "account"], requiredOnly: true },
    { id: "details", order: 4000, covers: ["date", "classification"] },
];

/** No celular, a mesma ordem, um assunto por tela, e a revisão no fim. */
const MOBILE_STEPS: readonly StepDecl[] = [
    { id: "nature", order: 1000 },
    { id: "description", order: 2000, parts: ["description"] },
    { id: "amount", order: 3000, parts: ["amount"] },
    { id: "account", order: 4000, parts: ["account"] },
    { id: "date", order: 5000 },
    { id: "classification", order: 6000, parts: ["classification"] },
    { id: "review", order: 9000 },
];

const HEADINGS: Record<"PAY" | "RECEIVE", OperationHeading> = {
    PAY: { title: "Pagar", description: "Registre um gasto que saiu de uma carteira ou entrou na fatura de um cartão.", submitText: "Registrar pagamento" },
    RECEIVE: { title: "Receber", description: "Registre um dinheiro que entrou em uma das suas carteiras, hoje ou em outra data.", submitText: "Registrar recebimento" },
};

/** O lançamento simples, a base que a anfitriã traz; as outras chegam pela rota. */
export const simpleBaseView: OperationBaseView<"SIMPLE"> = {
    key: "SIMPLE",
    steps: { desktop: DESKTOP_STEPS, mobile: MOBILE_STEPS },
    heading: ({ nature }) => HEADINGS[nature ?? "PAY"],
};

export type BaseStepContext = {
    host: StepHost;
    /** Partes da base que as intenções ativas substituem. */
    replaced: ReadonlySet<BasePart>;
    /** Partes que uma intenção ativa adiou: no computador, são linhas opcionais. */
    deferred: ReadonlySet<BasePart>;
    /** As linhas opcionais das intenções oferecidas, no computador. */
    intentRows: readonly { key: string; Row: StepComponent }[];
    /** Uma intenção ativa mostra o próprio cartão no lugar do da base. */
    hidesBase: boolean;
    /** Mensagem da intenção ativa que não aceita data futura; `null` quando a data é livre. */
    futureRefusal: string | null;
    /** Onde a revisão edita o valor e a data de quem tem passo próprio. */
    editAt: BaseEditSteps;
    summaries: (draft: PartialOperationDraft, options: OperationOptions) => SummaryCard[];
};

/** As telas de um passo base, uma ou mais. Os passos do computador e os do celular têm nomes diferentes. */
export function baseWizardSteps(stepId: string, context: BaseStepContext): WizardStep<PartialOperationDraft>[] {
    const { host, summaries, replaced, deferred, intentRows, hidesBase, editAt, futureRefusal } = context;
    const { options, searchTokens, stepOf } = host;
    const isRequired = (part: BasePart) => !replaced.has(part) && !deferred.has(part);

    switch (stepId) {
        case "launch":
            return launchSteps();
        case "funding":
            return fundingSteps(options, { amount: isRequired("amount"), account: isRequired("account") });
        case "details":
            return detailsSteps({ host, deferred, intentRows, futureRefusal, asksCategory: isRequired("classification") });
        case "nature":
            return natureSteps();
        case "description":
            return descriptionSteps();
        case "amount":
            return amountSteps(options);
        case "account":
            return accountSteps(options);
        case "date":
            return dateSteps(futureRefusal);
        case "classification":
            return classificationSteps(options, searchTokens);
        case "review":
            return reviewSteps({ options, summaries, replaced, editAt, hidesBase, stepOf });
        default:
            return [];
    }
}
