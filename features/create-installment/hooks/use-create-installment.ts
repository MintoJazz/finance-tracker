"use client";

import { useCallback, useMemo } from "react";
import {
    buildInstallmentDesktopSteps,
    buildInstallmentMobileSteps,
} from "@/features/create-installment/blocks/installment-wizard/steps";
import { createInstallmentAction } from "@/features/create-installment/actions/create-installment.action";
import { getInstallmentFormDefaults } from "@/features/create-installment/components/form-defaults";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type {
    CreateInstallmentModalInput,
    CreateInstallmentModalProps,
} from "@/features/create-installment/view/types";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";

const messages = (data: InstallmentFormValues) => ({
    successTitle: "Parcelamento criado",
    successDescription: `O parcelamento "${data.name}" foi criado com sucesso.`,
    errorTitle: "Erro ao criar parcelamento",
});

function useCreateInstallment({ defaultValues }: CreateInstallmentModalInput) {
    const persist = useCallback((data: InstallmentFormValues) => createInstallmentAction(data), []);
    const modal = useRouteFormModal<InstallmentFormValues>({ persist, messages });
    const initialData = useMemo(() => getInstallmentFormDefaults(defaultValues), [defaultValues]);
    return { ...modal, initialData };
}

export function useCreateInstallmentDesktop(input: CreateInstallmentModalInput): CreateInstallmentModalProps {
    const base = useCreateInstallment(input);
    const steps = useMemo(() => buildInstallmentDesktopSteps(input.options), [input.options]);
    return { ...base, steps };
}

export function useCreateInstallmentMobile(input: CreateInstallmentModalInput): CreateInstallmentModalProps {
    const base = useCreateInstallment(input);
    const steps = useMemo(() => buildInstallmentMobileSteps(input.options), [input.options]);
    return { ...base, steps };
}
