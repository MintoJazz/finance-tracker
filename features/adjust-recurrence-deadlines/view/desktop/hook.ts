"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustRecurrenceDeadlinesModal } from "@/features/adjust-recurrence-deadlines/hooks/use-adjust-recurrence-deadlines";
import { RECURRENCES_HREF, recurrenceHref, recurrencePanelHref } from "@/lib/routes";
import type { AdjustRecurrenceDeadlinesModalInput, AdjustRecurrenceDeadlinesModalProps } from "../types";

/** Aninhado, o ajuste volta para o painel; sozinho, fecha para a tela de fundo (lista ou página). */
export function useAdjustRecurrenceDeadlinesModalDesktop(input: AdjustRecurrenceDeadlinesModalInput): AdjustRecurrenceDeadlinesModalProps {
    const closeTo = useItemDrawerCloseTo({
        list: RECURRENCES_HREF,
        page: recurrenceHref(input.id),
        panel: recurrencePanelHref(input.id),
    });

    return useAdjustRecurrenceDeadlinesModal(input, { closeTo });
}
