"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustRecurrenceAmountModal } from "@/features/adjust-recurrence-amount/hooks/use-adjust-recurrence-amount";
import { RECURRENCES_HREF, recurrenceHref, recurrencePanelHref } from "@/lib/routes";
import type { AdjustRecurrenceAmountModalInput, AdjustRecurrenceAmountModalProps } from "../types";

/** Aninhado, o ajuste volta para o painel; sozinho, fecha para a tela de fundo (lista ou página). */
export function useAdjustRecurrenceAmountModalDesktop(input: AdjustRecurrenceAmountModalInput): AdjustRecurrenceAmountModalProps {
    const closeTo = useItemDrawerCloseTo({
        list: RECURRENCES_HREF,
        page: recurrenceHref(input.id),
        panel: recurrencePanelHref(input.id),
    });

    return useAdjustRecurrenceAmountModal(input, { closeTo });
}
