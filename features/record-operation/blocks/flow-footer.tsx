"use client";

import * as React from "react";
import { useWizard } from "@/components/wizard";
import { interpretFlow, reconcileIntents, type FlowDraft, type IntentFlow, type StepDecl } from "@/domain/operations/core/flow";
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
    const { data, step, update } = useWizard<PartialOperationDraft>();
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
        const rule = INTENT_RULES.find((candidate) => candidate.key === key);
        const next = flow.active.includes(key) ? null : (rule as { initialSlice?: (draft: FlowDraft) => unknown } | undefined)?.initialSlice?.(data as FlowDraft) ?? {};
        update({ intents: { [key]: next } } as Partial<PartialOperationDraft>);
    };

    return <IntentOffers offers={offers} onToggle={toggle} />;
}
