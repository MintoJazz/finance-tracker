"use client";

import * as React from "react";
import { useWizard, type WizardStep } from "@/components/wizard";
import type { PartialOperationDraft } from "../../models/operation-draft.schema";
import type { OperationOptions } from "../../models/operation-options.schema";
import type { StepProps, StepScreen } from "../extension.types";

/** Liga a tela de um passo ao assistente: lê o rascunho do `Wizard` e escreve nele, só na fatia dela. */
function ScreenHost({ screen, options, stepOf }: { screen: StepScreen; options: OperationOptions; stepOf: (subject: string) => string }) {
    const { data, update, goTo } = useWizard<PartialOperationDraft>();

    const props: StepProps = {
        draft: data,
        options,
        setBase: (patch) => update({ base: patch }),
        setIntentSlice: (key, slice) => update({ intents: { [key]: slice } } as Partial<PartialOperationDraft>),
        setKindSlice: (slice) => update({ kind: { slice } } as Partial<PartialOperationDraft>),
        goTo: (subject) => goTo(stepOf(subject)),
    };

    return <screen.Component {...props} />;
}

/** As telas de um passo viram passos do `Wizard`: um campo só, validado pelo schema da tela. */
export function screensToWizardSteps(screens: readonly StepScreen[], options: OperationOptions, stepOf: (subject: string) => string): WizardStep<PartialOperationDraft>[] {
    return screens.map((screen) => ({
        id: screen.id,
        title: screen.title,
        description: screen.description,
        submitText: screen.submitText,
        when: screen.when,
        schema: screen.schema,
        requireValid: screen.requireValid,
        keepFieldFocus: screen.keepFieldFocus,
        fields: [{ name: screen.field, children: () => <ScreenHost screen={screen} options={options} stepOf={stepOf} /> }],
    })) as WizardStep<PartialOperationDraft>[];
}
