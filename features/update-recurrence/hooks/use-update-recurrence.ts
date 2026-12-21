"use client";

import { useCallback, useMemo } from "react";
import { updateRecurrenceAction } from "@/features/update-recurrence/actions/update-recurrence.action";
import {
    buildRecurrenceEditDesktopSteps,
    buildRecurrenceEditMobileSteps,
} from "@/features/update-recurrence/blocks/steps";
import type { EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { EditRecurrenceModalInput, EditRecurrenceModalProps } from "@/features/update-recurrence/view/types";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: EditRecurrenceFormValues) => ({
    successTitle: "Recorrência atualizada",
    successDescription: `A recorrência "${data.name}" foi atualizada.`,
    errorTitle: "Erro ao editar recorrência",
});

function useEditRecurrence({ id, name, categoryId, subcategoryId }: EditRecurrenceModalInput) {
    const persist = useCallback((data: EditRecurrenceFormValues) => updateRecurrenceAction({ ...data, id }), [id]);
    const modal = useRouteFormModal<EditRecurrenceFormValues>({ persist, messages });
    const initialData = useMemo<EditRecurrenceFormValues>(
        () => ({ name, categoryId, subcategoryId, newCategory: null, newSubcategory: null }),
        [name, categoryId, subcategoryId],
    );
    return { ...modal, initialData };
}

export function useEditRecurrenceDesktop(input: EditRecurrenceModalInput): EditRecurrenceModalProps {
    const base = useEditRecurrence(input);
    const steps = useMemo(() => buildRecurrenceEditDesktopSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}

export function useEditRecurrenceMobile(input: EditRecurrenceModalInput): EditRecurrenceModalProps {
    const base = useEditRecurrence(input);
    const steps = useMemo(() => buildRecurrenceEditMobileSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}
