"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useChangeInstallmentCategory } from "@/features/change-installment-category/hooks/use-change-installment-category";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";
import type { ChangeInstallmentCategoryModalInput, ChangeInstallmentCategoryModalProps } from "../types";

/** Aninhada, a ação volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useChangeInstallmentCategoryDesktop(input: ChangeInstallmentCategoryModalInput): ChangeInstallmentCategoryModalProps {
    const { id } = input.installment;
    const closeTo = useItemDrawerCloseTo({
        list: INSTALLMENTS_HREF,
        page: installmentHref(id),
        panel: installmentPanelHref(id),
    });

    return useChangeInstallmentCategory(input, { closeTo });
}
