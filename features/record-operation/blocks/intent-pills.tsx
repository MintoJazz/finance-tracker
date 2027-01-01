"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { ChoiceButtons, type ChoiceOption } from "@/components/choice-buttons";
import { deepMergeWizardData, useWizard, type WizardStep } from "@/components/wizard";
import { FieldTitle } from "@/components/ui/field";
import { toggleIntent, type FlowDraft, type StepDecl } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { OptionPills } from "@/components/option-pills";
import { useFlow } from "../hooks/use-flow";
import { naturePatch } from "./steps/nature.step";

interface Props {
    baseSteps: readonly StepDecl[];
    extensions: readonly OperationExtension[];
    /** A origem não disse se é pagar ou receber. */
    asksNature: boolean;
    onDraftChange: (draft: PartialOperationDraft) => void;
}

type Nature = NonNullable<PartialOperationDraft["nature"]>;

const NATURES: readonly ChoiceOption<Nature>[] = [
    { value: "PAY", label: "Pagar", icon: ArrowUpRight, tone: "negative" },
    { value: "RECEIVE", label: "Receber", icon: ArrowDownLeft, tone: "positive" },
];

const isMissing = (step: WizardStep<PartialOperationDraft>, data: Partial<PartialOperationDraft>) => !!step.schema && !step.schema.safeParse(data).success;

/**
 * Computador: o que muda a operação inteira, à vista em todas as etapas, acima delas. Os opcionais não são
 * pílulas aqui, e sim linhas da última etapa. Quem muda no meio do caminho volta à primeira etapa que passou a faltar.
 */
export function IntentPills({ baseSteps, extensions, asksNature, onDraftChange }: Props) {
    const { data, step, steps, allSteps, draftRef, goTo, update } = useWizard<PartialOperationDraft>();
    const flow = useFlow({ baseSteps, extensions, onDraftChange });

    const goToMissing = (current: Partial<PartialOperationDraft>) => {
        const missing = steps.slice(0, steps.indexOf(step)).find((candidate) => isMissing(candidate, current));
        if (missing) goTo(missing.id);
    };

    // As etapas mudam um instante depois da intenção: só aí dá para saber qual falta.
    const hasToggled = React.useRef(false);
    const onStepsChange = React.useEffectEvent(() => {
        if (!hasToggled.current) return;
        hasToggled.current = false;
        goToMissing(data);
    });
    React.useEffect(() => onStepsChange(), [allSteps]);

    const toggle = (key: string) => {
        // O que está digitado na tela vale: é ele que diz o que já fica definido.
        const typed = deepMergeWizardData(data, draftRef.current?.() ?? {});
        hasToggled.current = true;
        update({ ...typed, intents: { ...typed.intents, ...toggleIntent(typed as FlowDraft, key, INTENT_RULES) } });
    };

    const changeNature = (nature: Nature) => {
        const patch = naturePatch(data, nature);
        // Antes do `update`: `goTo` grava o que está na tela por cima do rascunho.
        goToMissing(deepMergeWizardData(data, patch));
        update(patch);
    };

    const pills = flow.offered.flatMap(({ key, offer }) => (offer && !offer.isMobileOnly ? [{ ...offer, key, active: flow.active.includes(key) }] : []));

    return (
        <>
            {asksNature && (
                <div className="flex flex-col gap-1">
                    <FieldTitle>Tipo de operação</FieldTitle>
                    <ChoiceButtons aria-label="Tipo de operação" options={NATURES} value={data.nature ?? "PAY"} onChange={changeNature} />
                </div>
            )}
            <OptionPills options={pills} onSelect={toggle} ariaLabel="Opções da operação" className="px-0" />
        </>
    );
}
