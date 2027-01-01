"use client";

import * as React from "react";
import { useWizard, type WizardStep } from "@/components/wizard";
import { resetDependents } from "../../core/base-parts";
import { INTENT_RULES } from "../../core/intents";
import type { PartialOperationDraft } from "../../models/operation-draft.schema";
import type { StepHost, StepProps, StepScreen } from "../extension.types";

/** O que liga uma parte de um passo ao assistente: lê o rascunho do `Wizard` e escreve nele. */
export function useStepProps({ stepOf, ...host }: StepHost): StepProps {
    const { data, update, goTo } = useWizard<PartialOperationDraft>();

    return {
        ...host,
        draft: data,
        // Trocar de conta desfaz o que dependia dela, como a fatura escolhida.
        setBase: (patch) =>
            update({
                base: patch,
                ...(patch.accountId !== undefined && patch.accountId !== data.base?.accountId && { intents: resetDependents(data, "account", INTENT_RULES) }),
            }),
        setIntentSlice: (key, slice) => update({ intents: { [key]: slice } } as Partial<PartialOperationDraft>),
        setKindSlice: (slice) => update({ kind: { slice } } as Partial<PartialOperationDraft>),
        goTo: (subject) => goTo(stepOf(subject)),
    };
}

/** A tela de um passo, que escreve só na fatia dela. */
function ScreenHost({ screen, host }: { screen: StepScreen; host: StepHost }) {
    return <screen.Component {...useStepProps(host)} />;
}

/** As telas de um passo viram passos do `Wizard`: um campo só, validado pelo schema da tela. */
export function screensToWizardSteps(screens: readonly StepScreen[], host: StepHost): WizardStep<PartialOperationDraft>[] {
    return screens.map((screen) => ({
        id: screen.id,
        title: screen.title,
        description: screen.description,
        submitText: screen.submitText,
        when: screen.when,
        schema: screen.schema,
        requireValid: screen.requireValid,
        keepFieldFocus: screen.keepFieldFocus,
        fields: [{ name: screen.field, children: () => <ScreenHost screen={screen} host={host} /> }],
    })) as WizardStep<PartialOperationDraft>[];
}
