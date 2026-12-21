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
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: CreateRecurrenceFormValues) => ({
    successTitle: "Recorrência criada",
    successDescription: `A recorrência "${data.name}" foi criada com sucesso.`,
    errorTitle: "Erro ao criar recorrência",
});

function useCreateRecurrence(input: CreateRecurrenceModalInput) {
    const modal = useRouteFormModal<CreateRecurrenceFormValues>({ persist: createRecurrenceAction, messages });
    const initialData = useMemo(() => getCreateRecurrenceDefaults(input.defaultValues), [input.defaultValues]);
    return { ...modal, initialData };
}

export function useCreateRecurrenceDesktop(input: CreateRecurrenceModalInput): CreateRecurrenceModalProps {
    const base = useCreateRecurrence(input);
    const steps = useMemo(() => buildRecurrenceDesktopSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}

export function useCreateRecurrenceMobile(input: CreateRecurrenceModalInput): CreateRecurrenceModalProps {
    const base = useCreateRecurrence(input);
    const steps = useMemo(() => buildRecurrenceMobileSteps(input.options, translateIconSearchAction), [input.options]);
    return { ...base, steps };
}
