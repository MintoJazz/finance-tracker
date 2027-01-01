"use client";

import { useCallback, useMemo } from "react";
import { useItemDrawerCloseTo } from "@/components/side-drawer";
import { updateRecurrenceAction } from "@/features/update-recurrence/actions/update-recurrence.action";
import {
    buildRecurrenceEditDesktopSteps,
    buildRecurrenceEditMobileSteps,
} from "@/features/update-recurrence/blocks/steps";
import type { EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { EditRecurrenceModalInput, EditRecurrenceModalProps } from "@/features/update-recurrence/view/types";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { RECURRENCES_HREF, recurrenceHref, recurrencePanelHref } from "@/lib/routes";

const messages = (data: EditRecurrenceFormValues) => ({
    successTitle: "Recorrência atualizada",
    successDescription: `A recorrência "${data.name}" foi atualizada.`,
    errorTitle: "Erro ao editar recorrência",
});

function useEditRecurrence({ id, name, categoryId, subcategoryId, paymentMethod }: EditRecurrenceModalInput, closeTo?: string) {
    const persist = useCallback((data: EditRecurrenceFormValues) => updateRecurrenceAction({ ...data, id }), [id]);
    const modal = useRouteFormModal<EditRecurrenceFormValues>({ persist, messages, closeTo });
    const initialData = useMemo<EditRecurrenceFormValues>(
        () => ({ name, hasCategory: subcategoryId !== null, categoryId, subcategoryId, hasPaymentMethod: paymentMethod !== null, paymentMethod: paymentMethod && { id: paymentMethod.id, kind: paymentMethod.kind }, newCategory: null, newSubcategory: null }),
        [name, categoryId, subcategoryId, paymentMethod],
    );
    return { ...modal, initialData };
}

export function useEditRecurrenceDesktop(input: EditRecurrenceModalInput): EditRecurrenceModalProps {
    const closeTo = useItemDrawerCloseTo({
        list: RECURRENCES_HREF,
        page: recurrenceHref(input.id),
        panel: recurrencePanelHref(input.id),
    });
    const base = useEditRecurrence(input, closeTo);
    const steps = useMemo(() => buildRecurrenceEditDesktopSteps(input.options, input.direction, translateIconSearchAction), [input.options, input.direction]);
    return { ...base, steps };
}

export function useEditRecurrenceMobile(input: EditRecurrenceModalInput): EditRecurrenceModalProps {
    const base = useEditRecurrence(input);
    const steps = useMemo(() => buildRecurrenceEditMobileSteps(input.options, input.direction, translateIconSearchAction), [input.options, input.direction]);
    return { ...base, steps };
}
