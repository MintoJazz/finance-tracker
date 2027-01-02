"use client";

import * as React from "react";
import { useWizard } from "@/components/wizard";
import { interpretFlow, reconcileIntents, type Flow, type FlowDraft, type IntentFlow, type StepDecl } from "@/domain/operations/core/flow";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";

export const flowsOf = (extensions: readonly OperationExtension[]): IntentFlow[] => extensions.map((extension) => ({ key: extension.key, ...extension.flow }));

/** No computador, a intenção que não é pílula também não tem etapa: o que ela pede é um campo ou uma linha de outra. */
export const desktopExtensions = (extensions: readonly OperationExtension[]): OperationExtension[] =>
    extensions.map((extension) => (extension.offer?.isMobileOnly ? { ...extension, flow: { ...extension.flow, addSteps: [] } } : extension));

/** Liga às opções carregadas a oferta de quem depende delas; o fluxo só lê o rascunho. */
export const withOptions = (extensions: readonly OperationExtension[], options: OperationOptions): OperationExtension[] =>
    extensions.map(({ offerFor, ...extension }) => (offerFor ? { ...extension, flow: { ...extension.flow, offerWhen: (draft) => offerFor(draft as PartialOperationDraft, options) } } : extension));

/** As intenções oferecidas em algum passo, na ordem das extensões. */
export const offeredIn = ({ offers }: Flow, extensions: readonly OperationExtension[]): OperationExtension[] => {
    const keys = new Set(Object.values(offers).flat());
    return extensions.filter(({ key }) => keys.has(key));
};

interface Options {
    baseSteps: readonly StepDecl[];
    extensions: readonly OperationExtension[];
    onDraftChange: (draft: PartialOperationDraft) => void;
}

/**
 * O fluxo do rascunho atual, para quem mostra as intenções dentro do assistente. Concilia as intenções com o rascunho
 * (liga as automáticas, desliga as que perderam o requisito) e avisa a anfitriã de cada mudança, num efeito: o
 * `onChange` do `Wizard` roda durante a renderização.
 */
export function useFlow({ baseSteps, extensions, onDraftChange }: Options) {
    const { data, update } = useWizard<PartialOperationDraft>();
    const flows = React.useMemo(() => flowsOf(extensions), [extensions]);

    React.useEffect(() => onDraftChange(data as PartialOperationDraft), [data, onDraftChange]);

    React.useEffect(() => {
        const { intents, changed } = reconcileIntents(data as FlowDraft, flows, INTENT_RULES);
        if (changed) update({ intents } as Partial<PartialOperationDraft>);
    }, [data, flows, update]);

    const flow = interpretFlow(data as FlowDraft, baseSteps, flows, INTENT_RULES);
    return { ...flow, flows, offered: offeredIn(flow, extensions) };
}
