"use client";

import { useCallback, useMemo } from "react";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import type { AmountAdjustmentValues } from "@/domain/agreements/models/amount-adjustment.schema";
import { adjustRecurrenceAmountAction } from "@/features/adjust-recurrence-amount/actions/adjust-recurrence-amount.action";
import type {
    AdjustRecurrenceAmountModalInput,
    AdjustRecurrenceAmountModalProps,
} from "@/features/adjust-recurrence-amount/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const MESSAGES = {
    successTitle: "Ajuste de valor registrado",
    errorTitle: "Não foi possível registrar o ajuste de valor",
};

export function useAdjustRecurrenceAmountModal(
    { id, name, currentAmount }: AdjustRecurrenceAmountModalInput,
    { closeTo }: { closeTo?: string } = {},
): AdjustRecurrenceAmountModalProps {
    const persist = useCallback((data: AmountAdjustmentValues) => adjustRecurrenceAmountAction({ ...data, id }), [id]);
    const modal = useRouteFormModal<AmountAdjustmentValues>({ persist, messages: MESSAGES, closeTo });
    const initialData = useMemo<Partial<AmountAdjustmentValues>>(
        () => ({ amount: currentAmount ?? 0, reason: null, ...DEFAULT_EFFECTIVE_FROM }),
        [currentAmount],
    );

    return { ...modal, name, initialData };
}
