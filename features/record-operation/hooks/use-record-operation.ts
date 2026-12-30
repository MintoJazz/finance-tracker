"use client";

import { useCallback, useMemo, useState } from "react";
import type { WizardStep } from "@/components/wizard";
import { futureDateRefusal } from "@/domain/operations/core/base-parts";
import { buildInitialDraft } from "@/domain/operations/core/initial-draft";
import { interpretFlow, type FlowDraft } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { SummaryCard } from "@/domain/operations/core/summary";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationSeed } from "@/domain/operations/models/operation-seed.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { screensToWizardSteps } from "@/domain/operations/ui/frame/screen-steps";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { toCivilString } from "@/lib/civil-date";
import { executeOperationAction } from "../actions/execute-operation.action";
import { flowsOf } from "../blocks/flow-footer";
import { baseStepDeclsFor, baseWizardSteps } from "../blocks/steps";

export type RecordOperationInput = {
    seed: OperationSeed;
    /** `null` quando a carga falhou: a tela mostra `loadError` no lugar do formulário. */
    options: OperationOptions | null;
    loadError: string | null;
    /** As extensões que a rota montou: a anfitriã não importa nenhuma. */
    extensions: readonly OperationExtension[];
};

export type RecordOperationProps = {
    isOpen: boolean;
    loadError: string | null;
    steps: WizardStep<PartialOperationDraft>[];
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

function useRecordOperation({ extensions, ...input }: RecordOperationInput, viewport: "desktop" | "mobile"): RecordOperationProps {
    // Vale o que abriu o modal: gravar relê a rota, e o ciclo recém-pago viraria um erro com o modal ainda fechando.
    const [{ seed, options: loadedOptions, loadError }] = useState(input);
    const options = loadedOptions ?? NO_OPTIONS;
    const modal = useRouteFormModal<PartialOperationDraft>({ persist: executeOperationAction, messages });

    // O vencimento padrão é o dia local de quem abre, não o dia em UTC.
    const initialData = useMemo(() => buildInitialDraft(seed, options, toCivilString(new Date()), INTENT_RULES) as PartialOperationDraft, [seed, options]);
    const [draft, setDraft] = useState<PartialOperationDraft>(initialData);
    const onDraftChange = useCallback((next: PartialOperationDraft) => setDraft(next), []);

    const flows = useMemo(() => flowsOf(extensions), [extensions]);
    const flow = useMemo(() => interpretFlow(draft as FlowDraft, baseStepDeclsFor(seed), flows, INTENT_RULES), [draft, seed, flows]);

    const futureRefusal = futureDateRefusal(draft, INTENT_RULES);

    // As telas só mudam quando muda o conjunto de passos, não a cada tecla.
    const stepsKey = [...flow.steps.map((step) => step.id), ...flow.replaced, ...flow.active, futureRefusal].join("|");
    const steps = useMemo(() => {
        const summaries = (current: PartialOperationDraft, opts: OperationOptions): SummaryCard[] =>
            extensions.flatMap((extension) => (current.intents?.[extension.key] ? [extension.summary?.(current, opts) ?? null] : [])).filter((card): card is SummaryCard => !!card);

        const editAt = Object.assign({}, ...extensions.map((extension) => (flow.active.includes(extension.key) ? extension.editAt : null)));

        return flow.steps.flatMap(({ id }) => {
            const extension = extensions.find((candidate) => candidate.steps[id]);
            if (!extension) return baseWizardSteps(id, { viewport, options, searchTokens: translateIconSearchAction, summaries, replaced: flow.replaced, editAt, futureRefusal });
            const screens = extension.steps[id];
            return screensToWizardSteps(viewport === "desktop" ? (screens.desktop ?? screens.mobile) : screens.mobile, options);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [stepsKey, viewport, options, extensions]);

    return { ...modal, loadError, steps, initialData, extensions, onDraftChange };
}

export const useRecordOperationDesktop = (input: RecordOperationInput) => useRecordOperation(input, "desktop");
export const useRecordOperationMobile = (input: RecordOperationInput) => useRecordOperation(input, "mobile");
