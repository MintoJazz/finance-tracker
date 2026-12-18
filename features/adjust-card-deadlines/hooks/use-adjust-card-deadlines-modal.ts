"use client";

import { useCallback, useMemo } from "react";
import { DEFAULT_EFFECTIVE_FROM } from "@/modules/agreements/models/effective-from.schema";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import {
    CardDeadlinesAdjustmentSchema,
    CardDeadlinesDetailsSchema,
    type CardDeadlinesAdjustmentValues,
} from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";
import { cardDeadlinesAdjustFields } from "@/features/adjust-card-deadlines/components/fields";
import { adjustCardDeadlinesAction } from "@/features/adjust-card-deadlines/actions/adjust-card-deadlines.action";
import type {
    AdjustCardDeadlinesModalInput,
    AdjustCardDeadlinesModalProps,
} from "@/features/adjust-card-deadlines/view/types";

const MESSAGES = {
    successTitle: "Ajuste de prazos registrado",
    errorTitle: "Não foi possível registrar o ajuste de prazos",
};

export function useAdjustCardDeadlinesModal(
    input: AdjustCardDeadlinesModalInput
): AdjustCardDeadlinesModalProps {
    const persist = useCallback(
        (data: CardDeadlinesAdjustmentValues) =>
            adjustCardDeadlinesAction({ id: input.id, ...data }),
        [input.id]
    );

    const modal = useRouteFormModal<CardDeadlinesAdjustmentValues>({
        persist,
        messages: MESSAGES,
    });

    const initialData = useMemo<Partial<CardDeadlinesAdjustmentValues>>(
        () => ({
            closingDay: input.closingDay,
            dueDay: input.dueDay,
            ...DEFAULT_EFFECTIVE_FROM,
        }),
        [input.closingDay, input.dueDay]
    );

    return {
        ...modal,
        title: "Ajustar prazos",
        description: `Ajuste o fechamento e o vencimento da fatura de ${input.name}. Defina quando começa a valer.`,
        stepTitle: "Prazos",
        schema: CardDeadlinesAdjustmentSchema,
        detailsSchema: CardDeadlinesDetailsSchema,
        fields: cardDeadlinesAdjustFields,
        initialData,
    };
}
