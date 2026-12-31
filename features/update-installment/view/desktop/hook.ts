"use client";

import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { useUpdateInstallment } from "@/features/update-installment/hooks/use-update-installment";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";
import type { EditInstallmentModalInput, EditInstallmentModalProps } from "../types";

/** Aninhada, a ação volta para o painel; sozinha, fecha para a tela de fundo (lista ou página). */
export function useUpdateInstallmentDesktop(input: EditInstallmentModalInput): EditInstallmentModalProps {
    const { id } = input.installment;
    const closeTo = useItemDrawerCloseTo({
        list: INSTALLMENTS_HREF,
        page: installmentHref(id),
        panel: installmentPanelHref(id),
    });

    return useUpdateInstallment(input, { closeTo });
}
