"use client";

import { useMemo } from "react";
import { createRecurrenceAction } from "@/features/create-recurrence/actions/create-recurrence.action";
import { getCreateRecurrenceDefaults } from "@/features/create-recurrence/components/form-defaults";
import {
    buildRecurrenceDesktopSteps,
    buildRecurrenceMobileSteps,
} from "@/features/create-recurrence/blocks/steps";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type {
    CreateRecurrenceModalInput,
    CreateRecurrenceModalProps,
} from "@/features/create-recurrence/view/types";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { RECURRENCES_HREF } from "@/lib/routes";

const messages = (data: CreateRecurrenceFormValues) => ({
    successTitle: "Recorrência criada",
    successDescription: `A recorrência "${data.name}" foi criada com sucesso.`,
    errorTitle: "Erro ao criar recorrência",
});

function useCreateRecurrence(input: CreateRecurrenceModalInput, closeTo?: string) {
    const modal = useRouteFormModal<CreateRecurrenceFormValues>({ persist: createRecurrenceAction, messages, closeTo });
    const initialData = useMemo(() => getCreateRecurrenceDefaults(input.defaultValues), [input.defaultValues]);
    return { ...modal, initialData };
}

export function useCreateRecurrenceDesktop(input: CreateRecurrenceModalInput): CreateRecurrenceModalProps {
    // O drawer pode ter tomado o lugar de outro: fecha para a lista, não para ele.
    const base = useCreateRecurrence(input, useModalHref()(RECURRENCES_HREF));
    const steps = useMemo(() => buildRecurrenceDesktopSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}

export function useCreateRecurrenceMobile(input: CreateRecurrenceModalInput): CreateRecurrenceModalProps {
    const base = useCreateRecurrence(input);
    const steps = useMemo(() => buildRecurrenceMobileSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}
