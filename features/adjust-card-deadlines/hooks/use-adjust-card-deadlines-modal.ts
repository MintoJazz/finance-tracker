"use client";

import { useCallback, useMemo } from "react";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import type { CardDeadlinesAdjustmentValues } from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";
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
    input: AdjustCardDeadlinesModalInput,
    { closeTo }: { closeTo?: string } = {}
): AdjustCardDeadlinesModalProps {
    const persist = useCallback(
        (data: CardDeadlinesAdjustmentValues) =>
            adjustCardDeadlinesAction({ id: input.id, ...data }),
        [input.id]
    );

    const modal = useRouteFormModal<CardDeadlinesAdjustmentValues>({
        persist,
        messages: MESSAGES,
        closeTo,
    });

    const initialData = useMemo<Partial<CardDeadlinesAdjustmentValues>>(
        () => ({
            closingDay: input.closingDay,
            dueDay: input.dueDay,
            ...DEFAULT_EFFECTIVE_FROM,
        }),
        [input.closingDay, input.dueDay]
    );

    return { ...modal, name: input.name, initialData };
}
