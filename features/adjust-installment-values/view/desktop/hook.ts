"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useAdjustInstallmentValues } from "@/features/adjust-installment-values/hooks/use-adjust-installment-values";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";
import type { AdjustInstallmentValuesModalInput, AdjustInstallmentValuesModalProps } from "../types";

/** Aninhada, a ação volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useAdjustInstallmentValuesDesktop(input: AdjustInstallmentValuesModalInput): AdjustInstallmentValuesModalProps {
    const { id } = input.installment;
    const closeTo = useItemDrawerCloseTo({
        list: INSTALLMENTS_HREF,
        page: installmentHref(id),
        panel: installmentPanelHref(id),
    });

    return useAdjustInstallmentValues(input, { closeTo });
}
