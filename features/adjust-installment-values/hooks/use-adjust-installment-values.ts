"use client";

import { useCallback } from "react";
import { adjustInstallmentValuesAction } from "@/features/adjust-installment-values/actions/adjust-installment-values.action";
import type {
    AdjustInstallmentValuesResult,
    AdjustInstallmentValuesValues,
} from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import type {
    AdjustInstallmentValuesModalInput,
    AdjustInstallmentValuesModalProps,
} from "@/features/adjust-installment-values/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { formatMoney } from "@/lib/formatters";

const messages = { successTitle: "Valores e parcelas atualizados", errorTitle: "Erro ao ajustar valores e parcelas" };

const describeSuccess = (
    _values: AdjustInstallmentValuesValues,
    { totalInstallments, totalAmount, updatedCount, addedCount, cancelledCount }: AdjustInstallmentValuesResult,
) =>
    updatedCount + addedCount + cancelledCount > 0
        ? `${totalInstallments}x • total ${formatMoney(totalAmount)}.`
        : "Nenhuma alteração foi necessária nas parcelas em aberto.";

export function useAdjustInstallmentValues({ installment }: AdjustInstallmentValuesModalInput, { closeTo }: { closeTo?: string } = {}): AdjustInstallmentValuesModalProps {
    const persist = useCallback(
        (values: AdjustInstallmentValuesValues) => adjustInstallmentValuesAction({ ...values, id: installment.id }),
        [installment.id],
    );
    const modal = useRouteFormModal<AdjustInstallmentValuesValues, AdjustInstallmentValuesResult>({ persist, messages, describeSuccess, closeTo });

    return { ...modal, installment };
}
