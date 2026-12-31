"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustInstallmentDeadlines } from "@/features/adjust-installment-deadlines/hooks/use-adjust-installment-deadlines";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";
import type { AdjustInstallmentDeadlinesModalInput, AdjustInstallmentDeadlinesModalProps } from "../types";

/** Aninhada, a ação volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useAdjustInstallmentDeadlinesDesktop(input: AdjustInstallmentDeadlinesModalInput): AdjustInstallmentDeadlinesModalProps {
    const { id } = input.installment;
    const closeTo = useItemDrawerCloseTo({
        list: INSTALLMENTS_HREF,
        page: installmentHref(id),
        panel: installmentPanelHref(id),
    });

    return useAdjustInstallmentDeadlines(input, { closeTo });
}
