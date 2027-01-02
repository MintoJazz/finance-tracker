"use client";

import { ALREADY_IN_TOTAL_OPTION, alreadyInTotalText } from "@/domain/cycles/ui/components/already-in-total-option";
import { ToggleOptionRow } from "@/components/option-rows";
import type { StepProps } from "@/domain/operations/ui/extension.types";
import { unitemizedInvoiceOf } from "../unitemized-invoice-of";

/** Computador: a opção no bloco "Opcional". */
export function AlreadyInInvoiceTotalRow({ draft, options, setIntentSlice }: StepProps) {
    const isOn = draft.intents?.ALREADY_IN_INVOICE_TOTAL != null;
    const available = unitemizedInvoiceOf(draft, options)?.amount ?? 0;
    return (
        <ToggleOptionRow
            icon={ALREADY_IN_TOTAL_OPTION.icon}
            label={ALREADY_IN_TOTAL_OPTION.label}
            text={alreadyInTotalText(isOn, draft.base?.amount ?? 0, available)}
            isOn={isOn}
            onChange={(next) => setIntentSlice("ALREADY_IN_INVOICE_TOTAL", next ? {} : null)}
        />
    );
}
