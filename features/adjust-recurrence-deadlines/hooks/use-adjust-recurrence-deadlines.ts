"use client";

import { useCallback, useMemo } from "react";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import {
    RecurrenceDeadlinesAdjustmentDetailsSchema,
    RecurrenceDeadlinesAdjustmentSchema,
    type RecurrenceDeadlinesAdjustmentValues,
} from "@/modules/recurrences/models/schemas/recurrence-adjustment.schema";
import { deadlineFields } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { adjustRecurrenceDeadlinesAction } from "@/features/adjust-recurrence-deadlines/actions/adjust-recurrence-deadlines.action";
import type {
    AdjustRecurrenceDeadlinesModalInput,
    AdjustRecurrenceDeadlinesModalProps,
} from "@/features/adjust-recurrence-deadlines/view/types";

const MESSAGES = {
    successTitle: "Ajuste de prazos registrado",
    errorTitle: "Não foi possível registrar o ajuste de prazos",
};

export function useAdjustRecurrenceDeadlinesModal(
    input: AdjustRecurrenceDeadlinesModalInput
): AdjustRecurrenceDeadlinesModalProps {
    const persist = useCallback(
        (data: RecurrenceDeadlinesAdjustmentValues) =>
            adjustRecurrenceDeadlinesAction({ id: input.balanceId, ...data }),
        [input.balanceId]
    );

    const modal = useRouteFormModal<RecurrenceDeadlinesAdjustmentValues>({
        persist,
        messages: MESSAGES,
    });

    const initialData = useMemo<Partial<RecurrenceDeadlinesAdjustmentValues>>(
        () => ({
            frequency: input.frequency,
            hasCustomClosingDate: input.closingDay != null,
            dueDay: input.dueDay,
            dueMonth: input.dueMonth,
            closingDay: input.closingDay ?? null,
            closingMonth: input.closingMonth ?? null,
            ...DEFAULT_EFFECTIVE_FROM,
        }),
        [input]
    );

    return {
        ...modal,
        title: "Ajustar prazos",
        description: `Ajuste o vencimento e o fechamento de ${input.name}. Defina quando começa a valer.`,
        stepTitle: "Prazos",
        schema: RecurrenceDeadlinesAdjustmentSchema,
        detailsSchema: RecurrenceDeadlinesAdjustmentDetailsSchema,
        fields: deadlineFields,
        initialData,
    };
}
