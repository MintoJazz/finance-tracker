"use client";

import * as React from "react";
import { useWizard } from "@/components/wizard";
import { interpretFlow, keepStepWith, reconcileIntents, stepOf, toggleIntent, type FlowDraft, type IntentFlow, type StepDecl } from "@/domain/operations/core/flow";
import { replacedParts } from "@/domain/operations/core/base-parts";
import { isClassificationEmpty } from "@/domain/categories/models/category-classification.schema";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { IntentOffers } from "@/domain/operations/ui/frame/intent-offers";

/** O passo lógico de uma tela: as telas de um mesmo passo compartilham o prefixo antes do ponto. */
const logicalStepId = (screenId: string) => screenId.split(".")[0];

export const flowsOf = (extensions: readonly OperationExtension[]): IntentFlow[] => extensions.map((extension) => ({ key: extension.key, ...extension.flow }));

/**
 * Rodapé do assistente: concilia as intenções com o rascunho (liga as automáticas, desliga as que
 * perderam o requisito) e mostra como opção as intenções oferecidas no passo atual. Também avisa a
 * anfitriã de cada mudança do rascunho, num efeito: o `onChange` do `Wizard` roda durante a renderização.
 */
export function FlowFooter({ baseSteps, extensions, onDraftChange }: { baseSteps: readonly StepDecl[]; extensions: readonly OperationExtension[]; onDraftChange: (draft: PartialOperationDraft) => void }) {
    const { data, step, steps, goTo, update } = useWizard<PartialOperationDraft>();
    const flows = React.useMemo(() => flowsOf(extensions), [extensions]);

    React.useEffect(() => onDraftChange(data as PartialOperationDraft), [data, onDraftChange]);

    React.useEffect(() => {
        const { intents, changed } = reconcileIntents(data as FlowDraft, flows, INTENT_RULES);
        if (changed) update({ intents } as Partial<PartialOperationDraft>);
    }, [data, flows, update]);

    const flow = interpretFlow(data as FlowDraft, baseSteps, flows, INTENT_RULES);
    // A chave é a da intenção: o texto da opção pode vir de um formulário, que a guarda num campo com outro nome.
    const offers = (flow.offers[logicalStepId(step.id)] ?? []).flatMap((key) => {
        const extension = extensions.find((candidate) => candidate.key === key);
        return extension?.offer ? [{ ...extension.offer, key, active: flow.active.includes(key) }] : [];
    });

    // A etapa que só passa a existir depois de ligar ou desligar uma opção: vai para lá quando ela aparecer.
    const pendingStep = React.useRef<string | null>(null);
    const hasScreen = React.useCallback((id: string) => steps.some((screen) => logicalStepId(screen.id) === id), [steps]);
    React.useEffect(() => {
        const target = pendingStep.current;
        if (!target || !hasScreen(target)) return;
        pendingStep.current = null;
        goTo(target);
    }, [hasScreen, goTo]);

    const toggle = (key: string) => {
        const current = logicalStepId(step.id);
        const toggled = toggleIntent(data as FlowDraft, key, INTENT_RULES);
        // Ligar não tira a pessoa da tela em que ela está.
        const kept = toggled[key] === null ? {} : keepStepWith({ ...data, intents: { ...data.intents, ...toggled } } as FlowDraft, key, baseSteps.find(({ id }) => id === current), INTENT_RULES);
        const intents: Record<string, unknown> = { ...toggled, ...kept };
        const next = { ...data, intents: { ...data.intents, ...intents } };
        const orderOf = (id: string) => [...baseSteps, ...flow.steps].find((candidate) => candidate.id === id)?.order ?? 0;
        // O que volta a ser exigido e está vazio: quem já passou do lugar dele vai para lá, primeiro a categoria.
        const replaced = replacedParts(next, INTENT_RULES);
        const missing = [
            ...(!replaced.has("classification") && isClassificationEmpty(data) ? [stepOf(baseSteps, "classification")] : []),
            ...(!replaced.has("account") && !data.base?.accountId ? [stepOf(baseSteps, "account")] : []),
        ].find((id) => orderOf(current) > orderOf(id));
        // Desligar a opção que trouxe esta tela: volta ao começo do passo, e não a uma tela adiante, que pularia as do meio.
        const remains = interpretFlow(next as FlowDraft, baseSteps, flows, INTENT_RULES).steps.some(({ id }) => id === current) && (step.when?.(next) ?? true);

        pendingStep.current = null;
        // Antes do `update`: `goTo` grava o que está na tela por cima do rascunho.
        if (!remains && intents[key] === null) goTo(current);
        else if (missing && hasScreen(missing)) goTo(missing);
        else if (missing) pendingStep.current = missing;
        update({ intents } as Partial<PartialOperationDraft>);
    };

    return <IntentOffers offers={offers} onToggle={toggle} />;
}
