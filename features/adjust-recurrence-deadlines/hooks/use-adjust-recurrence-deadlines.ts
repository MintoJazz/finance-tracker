"use client";

import { useCallback, useMemo } from "react";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import { adjustRecurrenceDeadlinesAction } from "@/features/adjust-recurrence-deadlines/actions/adjust-recurrence-deadlines.action";
import type { RecurrenceDeadlinesAdjustmentValues } from "@/features/adjust-recurrence-deadlines/schemas/adjust-recurrence-deadlines.schema";
import type {
    AdjustRecurrenceDeadlinesModalInput,
    AdjustRecurrenceDeadlinesModalProps,
} from "@/features/adjust-recurrence-deadlines/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const MESSAGES = {
    successTitle: "Ajuste de prazos registrado",
    errorTitle: "Não foi possível registrar o ajuste de prazos",
};

export function useAdjustRecurrenceDeadlinesModal(
    input: AdjustRecurrenceDeadlinesModalInput,
    { closeTo }: { closeTo?: string } = {},
): AdjustRecurrenceDeadlinesModalProps {
    const { id, name, frequency, dueDay, dueMonth, closingDay, closingMonth } = input;
    const persist = useCallback(
        (data: RecurrenceDeadlinesAdjustmentValues) => adjustRecurrenceDeadlinesAction({ ...data, id }),
        [id],
    );
    const modal = useRouteFormModal<RecurrenceDeadlinesAdjustmentValues>({ persist, messages: MESSAGES, closeTo });
    const initialData = useMemo<Partial<RecurrenceDeadlinesAdjustmentValues>>(
        () => ({
            frequency,
            hasCustomClosingDate: closingDay != null,
            dueDay,
            dueMonth,
            closingDay,
            closingMonth,
            ...DEFAULT_EFFECTIVE_FROM,
        }),
        [frequency, dueDay, dueMonth, closingDay, closingMonth],
    );

    return { ...modal, name, initialData };
}
