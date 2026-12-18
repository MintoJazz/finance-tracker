"use client";

import { useCallback, useMemo } from "react";
import { AmountAdjustmentDetailsSchema } from "@/modules/agreements/models/amount-adjustment.schema";
import { DEFAULT_EFFECTIVE_FROM } from "@/modules/agreements/models/effective-from.schema";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import {
    CardLimitAdjustmentSchema,
    type CardLimitAdjustmentValues,
} from "@/features/adjust-card-limit/schemas/adjust-card-limit.schema";
import { cardLimitAdjustFields } from "@/features/adjust-card-limit/components/fields";
import { adjustCardLimitAction } from "@/features/adjust-card-limit/actions/adjust-card-limit.action";
import type { AdjustCardLimitModalInput, AdjustCardLimitModalProps } from "@/features/adjust-card-limit/view/types";

const MESSAGES = {
    successTitle: "Ajuste de limite registrado",
    errorTitle: "Não foi possível registrar o ajuste de limite",
};

export function useAdjustCardLimitModal(
    input: AdjustCardLimitModalInput
): AdjustCardLimitModalProps {
    const persist = useCallback(
        (data: CardLimitAdjustmentValues) =>
            adjustCardLimitAction({ id: input.id, ...data }),
        [input.id]
    );

    const modal = useRouteFormModal<CardLimitAdjustmentValues>({
        persist,
        messages: MESSAGES,
    });

    const initialData = useMemo<Partial<CardLimitAdjustmentValues>>(
        () => ({ amount: input.limit, reason: null, ...DEFAULT_EFFECTIVE_FROM }),
        [input.limit]
    );

    return {
        ...modal,
        title: "Ajustar limite",
        description: `Ajuste o limite de ${input.name}. Defina quando começa a valer.`,
        stepTitle: "Limite",
        schema: CardLimitAdjustmentSchema,
        detailsSchema: AmountAdjustmentDetailsSchema,
        fields: cardLimitAdjustFields,
        initialData,
    };
}
