"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useChangeInstallmentCard } from "@/features/change-installment-card/hooks/use-change-installment-card";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";
import type { ChangeInstallmentCardModalInput, ChangeInstallmentCardModalProps } from "../types";

/** Aninhada, a ação volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useChangeInstallmentCardDesktop(input: ChangeInstallmentCardModalInput): ChangeInstallmentCardModalProps {
    const { id } = input.installment;
    const closeTo = useItemDrawerCloseTo({
        list: INSTALLMENTS_HREF,
        page: installmentHref(id),
        panel: installmentPanelHref(id),
    });

    return useChangeInstallmentCard(input, { closeTo });
}
