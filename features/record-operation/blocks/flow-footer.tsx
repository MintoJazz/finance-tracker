"use client";

import * as React from "react";
import { useWizard } from "@/components/wizard";
import { interpretFlow, keepStepWith, stepOf, toggleIntent, type FlowDraft, type StepDecl } from "@/domain/operations/core/flow";
import { replacedParts } from "@/domain/operations/core/base-parts";
import { isClassificationEmpty } from "@/domain/categories/models/category-classification.schema";
import { INTENT_RULES, type BasePart } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";
import { IntentOffers } from "@/domain/operations/ui/frame/intent-offers";
import { useFlow } from "../hooks/use-flow";

/** O passo lógico de uma tela: as telas de um mesmo passo compartilham o prefixo antes do ponto. */
const logicalStepId = (screenId: string) => screenId.split(".")[0];

const EMPTY: Partial<Record<BasePart, (data: Partial<PartialOperationDraft>) => boolean>> = {
    amount: ({ base }) => !base?.amount,
    account: ({ base }) => !base?.accountId,
    classification: isClassificationEmpty,
};

/** Celular: o rodapé do assistente, com as intenções oferecidas no passo atual como pílulas. */
export function FlowFooter({ baseSteps, extensions, onDraftChange }: { baseSteps: readonly StepDecl[]; extensions: readonly OperationExtension[]; onDraftChange: (draft: PartialOperationDraft) => void }) {
    const { data, step, steps, goTo, update } = useWizard<PartialOperationDraft>();
    const { flows, ...flow } = useFlow({ baseSteps, extensions, onDraftChange });

    // A chave é a da intenção: o texto da opção pode vir de um formulário, que a guarda num campo com outro nome.
    const here = flow.offers[logicalStepId(step.id)] ?? [];
    const offers = flow.offered.flatMap(({ key, offer }) => (offer && here.includes(key) ? [{ ...offer, key, active: flow.active.includes(key) }] : []));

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
        // O que volta a ser exigido e está vazio: quem já passou do lugar dele vai para lá, começando pelo primeiro.
        const replaced = replacedParts(next, INTENT_RULES);
        const missing = (Object.keys(EMPTY) as BasePart[])
            .filter((part) => !replaced.has(part) && EMPTY[part]?.(data))
            .map((part) => stepOf(baseSteps, part))
            .sort((a, b) => orderOf(a) - orderOf(b))
            .find((id) => orderOf(current) > orderOf(id));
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
