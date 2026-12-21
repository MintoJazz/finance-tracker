"use client";

import { useCallback, useMemo } from "react";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { AmountAdjustmentDetailsSchema } from "@/domain/agreements/models/amount-adjustment.schema";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import {
    RecurrenceAmountAdjustmentSchema,
    type RecurrenceAmountAdjustmentValues,
} from "@/modules/recurrences/models/schemas/recurrence-adjustment.schema";
import { amountAdjustFields } from "@/domain/agreements/ui/components/amount-fields";
import { adjustRecurrenceAmountAction } from "@/features/adjust-recurrence-amount/actions/adjust-recurrence-amount.action";
import type {
    AdjustRecurrenceAmountModalInput,
    AdjustRecurrenceAmountModalProps,
} from "@/features/adjust-recurrence-amount/view/types";

const MESSAGES = {
    successTitle: "Ajuste de valor registrado",
    errorTitle: "Não foi possível registrar o ajuste de valor",
};

const AMOUNT_FIELDS = amountAdjustFields("Novo valor");

export function useAdjustRecurrenceAmountModal(
    input: AdjustRecurrenceAmountModalInput
): AdjustRecurrenceAmountModalProps {
    const persist = useCallback(
        (data: RecurrenceAmountAdjustmentValues) =>
            adjustRecurrenceAmountAction({ id: input.balanceId, ...data }),
        [input.balanceId]
    );

    const modal = useRouteFormModal<RecurrenceAmountAdjustmentValues>({
        persist,
        messages: MESSAGES,
    });

    const initialData = useMemo<Partial<RecurrenceAmountAdjustmentValues>>(
        () => ({
            amount: input.currentAmount,
            reason: null,
            ...DEFAULT_EFFECTIVE_FROM,
        }),
        [input.currentAmount]
    );

    return {
        ...modal,
        title: "Ajustar valor",
        description: `Ajuste o valor de ${input.name}. Defina quando começa a valer.`,
        stepTitle: "Valores",
        schema: RecurrenceAmountAdjustmentSchema,
        detailsSchema: AmountAdjustmentDetailsSchema,
        fields: AMOUNT_FIELDS,
        initialData,
    };
}
