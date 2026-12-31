"use client";

import { useCallback, useMemo } from "react";
import type { AmountAdjustmentValues } from "@/domain/agreements/models/amount-adjustment.schema";
import { DEFAULT_EFFECTIVE_FROM } from "@/domain/agreements/core/effective-from.defaults";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { adjustCardLimitAction } from "@/features/adjust-card-limit/actions/adjust-card-limit.action";
import type { AdjustCardLimitModalInput, AdjustCardLimitModalProps } from "@/features/adjust-card-limit/view/types";

const MESSAGES = {
    successTitle: "Ajuste de limite registrado",
    errorTitle: "Não foi possível registrar o ajuste de limite",
};

export function useAdjustCardLimitModal(
    input: AdjustCardLimitModalInput,
    { closeTo }: { closeTo?: string } = {}
): AdjustCardLimitModalProps {
    const persist = useCallback(
        (data: AmountAdjustmentValues) =>
            adjustCardLimitAction({ id: input.id, ...data }),
        [input.id]
    );

    const modal = useRouteFormModal<AmountAdjustmentValues>({
        persist,
        messages: MESSAGES,
        closeTo,
    });

    const initialData = useMemo<Partial<AmountAdjustmentValues>>(
        () => ({ amount: input.limit, reason: null, ...DEFAULT_EFFECTIVE_FROM }),
        [input.limit]
    );

    return { ...modal, name: input.name, initialData };
}
