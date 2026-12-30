"use client";

import { useCallback, useMemo, useState } from "react";
import type { WizardStep } from "@/components/wizard";
import { futureDateRefusal, isAccountOptional } from "@/domain/operations/core/base-parts";
import { buildInitialDraft } from "@/domain/operations/core/initial-draft";
import { interpretFlow, stepOf, type FlowDraft, type StepDecl } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import type { OperationBaseView, OperationExtension } from "@/domain/operations/ui/extension.types";
import { screensToWizardSteps } from "@/domain/operations/ui/frame/screen-steps";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { toCivilString } from "@/lib/civil-date";
import { executeOperationAction } from "../actions/execute-operation.action";
import { flowsOf } from "../blocks/flow-footer";
import { baseWizardSteps, simpleBaseView } from "../blocks/steps";

export type RecordOperationInput = {
    seed: OperationSeed;
    /** `null` quando a carga falhou: a tela mostra `loadError` no lugar do formulário. */
    options: OperationOptions | null;
    loadError: string | null;
    /** As bases além do lançamento simples, montadas pela rota. */
    bases: readonly OperationBaseView[];
    /** As extensões que a rota montou: a anfitriã não importa nenhuma. */
    extensions: readonly OperationExtension[];
};

export type RecordOperationProps = {
    isOpen: boolean;
    loadError: string | null;
    steps: WizardStep<PartialOperationDraft>[];
    /** As etapas da base: o rodapé precisa delas para saber onde cada opção aparece. */
    baseSteps: readonly StepDecl[];
    initialData: PartialOperationDraft;
    extensions: readonly OperationExtension[];
    onSubmit: (draft: PartialOperationDraft) => Promise<void>;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
    onDraftChange: (draft: PartialOperationDraft) => void;
};

const NO_OPTIONS: OperationOptions = { accounts: [], categories: [], subcategories: [] };

const messages = {
    successTitle: "Operação registrada",
    successDescription: "O lançamento foi salvo com sucesso.",
    errorTitle: "Erro ao registrar operação",
};

function useRecordOperation({ bases, extensions, ...input }: RecordOperationInput, viewport: "desktop" | "mobile"): RecordOperationProps {
    // Vale o que abriu o modal: gravar relê a rota, e o ciclo recém-pago viraria um erro com o modal ainda fechando.
    const [{ seed, options: loadedOptions, loadError }] = useState(input);
    const options = loadedOptions ?? NO_OPTIONS;
    const modal = useRouteFormModal<PartialOperationDraft>({ persist: executeOperationAction, messages });

    // O vencimento padrão é o dia local de quem abre, não o dia em UTC.
    const initialData = useMemo(() => buildInitialDraft(seed, options, toCivilString(new Date()), INTENT_RULES) as PartialOperationDraft, [seed, options]);
    const [draft, setDraft] = useState<PartialOperationDraft>(initialData);
    const onDraftChange = useCallback((next: PartialOperationDraft) => setDraft(next), []);

    const base = bases.find(({ key }) => key === seed.kind?.key) ?? (simpleBaseView as OperationBaseView);
    // A natureza some quando a origem a trouxe.
    const baseSteps = useMemo(() => base.steps[viewport].filter((step) => step.id !== "nature" || !seed.nature), [base, viewport, seed]);
    const flows = useMemo(() => flowsOf(extensions), [extensions]);
    const flow = useMemo(() => interpretFlow(draft as FlowDraft, baseSteps, flows, INTENT_RULES), [draft, baseSteps, flows]);

    const futureRefusal = futureDateRefusal(draft, INTENT_RULES);
    const optionalAccount = isAccountOptional(draft, INTENT_RULES);
    const hidesBase = extensions.some(({ key, replacesBaseSummary }) => replacesBaseSummary && flow.active.includes(key));

    // As telas só mudam quando muda o conjunto de passos, não a cada tecla.
    const stepsKey = [...flow.steps.map((step) => step.id), ...flow.replaced, ...flow.active, futureRefusal].join("|");
    const steps = useMemo(() => {
        const summaries = (current: PartialOperationDraft, opts: OperationOptions): SummaryCard[] =>
            [base.summary?.(current, opts), ...extensions.map((extension) => (current.intents?.[extension.key] ? extension.summary?.(current, opts) : null))].filter((card): card is SummaryCard => !!card);

        const stepIn = (subject: string) => stepOf(baseSteps, subject);

        return flow.steps.flatMap(({ id }) => {
            const screens = base.screens?.[id] ?? extensions.find((candidate) => candidate.steps[id])?.steps[id];
            if (!screens) return baseWizardSteps(id, { viewport, options, searchTokens: translateIconSearchAction, summaries, replaced: flow.replaced, optionalAccount, hidesBase, editAt: base.editAt ?? {}, futureRefusal, stepOf: stepIn });
            return screensToWizardSteps(viewport === "desktop" ? (screens.desktop ?? screens.mobile) : screens.mobile, options, stepIn);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stepsKey, viewport, options, base, baseSteps, extensions]);

    return { ...modal, loadError, steps, baseSteps, initialData, extensions, onDraftChange };
}

export const useRecordOperationDesktop = (input: RecordOperationInput) => useRecordOperation(input, "desktop");
export const useRecordOperationMobile = (input: RecordOperationInput) => useRecordOperation(input, "mobile");
