"use client";

import * as React from "react";
import { useWizard } from "@/components/wizard";
import { interpretFlow, reconcileIntents, stepOf, toggleIntent, type FlowDraft, type IntentFlow, type StepDecl } from "@/domain/operations/core/flow";
import { isAccountOptional, replacedParts } from "@/domain/operations/core/base-parts";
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
    const { data, step, goTo, update } = useWizard<PartialOperationDraft>();
    const flows = React.useMemo(() => flowsOf(extensions), [extensions]);

    React.useEffect(() => onDraftChange(data as PartialOperationDraft), [data, onDraftChange]);

    React.useEffect(() => {
        const { intents, changed } = reconcileIntents(data as FlowDraft, flows, INTENT_RULES);
        if (changed) update({ intents } as Partial<PartialOperationDraft>);
    }, [data, flows, update]);

    const flow = interpretFlow(data as FlowDraft, baseSteps, flows, INTENT_RULES);
    const offers = (flow.offers[logicalStepId(step.id)] ?? []).flatMap((key) => {
        const extension = extensions.find((candidate) => candidate.key === key);
        return extension?.offer ? [{ key, ...extension.offer, active: flow.active.includes(key) }] : [];
    });

    const toggle = (key: string) => {
        const intents = toggleIntent(data as FlowDraft, key, INTENT_RULES);
        const next = { ...data, intents: { ...data.intents, ...intents } };
        // O que era opcional volta a ser exigido: quem já passou por ele sem escolher volta para lá.
        const orderOf = (id: string) => flow.steps.find((candidate) => candidate.id === id)?.order ?? 0;
        const accountStep = stepOf(baseSteps, "account");
        const isRequired = !isAccountOptional(next, INTENT_RULES);
        // Antes do `update`: `goTo` grava o que está na tela por cima do rascunho.
        const isPast = (id: string) => orderOf(logicalStepId(step.id)) > orderOf(id);
        // A etapa da categoria ainda não existe no celular: volta para a de antes dela.
        const needsCategory = isClassificationEmpty(data) && !replacedParts(next, INTENT_RULES).has("classification");
        const beforeCategory = stepOf(baseSteps, "details");
        // Desligar a opção que trouxe esta tela: volta ao começo do passo, e não a uma tela adiante, que pularia as do meio.
        const current = logicalStepId(step.id);
        const remains = interpretFlow(next as FlowDraft, baseSteps, flows, INTENT_RULES).steps.some(({ id }) => id === current) && (step.when?.(next) ?? true);
        if (!remains && intents[key] === null) goTo(current);
        else if (needsCategory && isPast(beforeCategory)) goTo(beforeCategory);
        else if (isRequired && !data.base?.accountId && isPast(accountStep)) goTo(accountStep);
        update({ intents } as Partial<PartialOperationDraft>);
    };

    return <IntentOffers offers={offers} onToggle={toggle} />;
}
