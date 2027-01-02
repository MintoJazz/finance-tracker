"use client";

import { useCallback, useMemo } from "react";
import {
    buildInstallmentDesktopSteps,
    buildInstallmentMobileSteps,
} from "@/features/create-installment/blocks/installment-wizard/steps";
import { createInstallmentAction } from "@/features/create-installment/actions/create-installment.action";
import { canBeInInvoiceTotal } from "@/features/create-installment/components/in-invoice-total";
import { getInstallmentFormDefaults } from "@/features/create-installment/components/form-defaults";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type {
    CreateInstallmentModalInput,
    CreateInstallmentModalProps,
} from "@/features/create-installment/view/types";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { INSTALLMENTS_HREF } from "@/lib/routes";

const messages = (data: InstallmentFormValues) => ({
    successTitle: "Parcelamento criado",
    successDescription: `O parcelamento "${data.name}" foi criado com sucesso.`,
    errorTitle: "Erro ao criar parcelamento",
});

function useCreateInstallment({ options, defaultValues }: CreateInstallmentModalInput, closeTo?: string) {
    const persist = useCallback((data: InstallmentFormValues) =>
        // A opção que saiu da tela, porque o cartão ou a data mudou, não vale.
        createInstallmentAction({ ...data, inInvoiceTotal: Boolean(data.inInvoiceTotal) && canBeInInvoiceTotal(data, options) }), [options]);
    const modal = useRouteFormModal<InstallmentFormValues>({ persist, messages, closeTo });
    const initialData = useMemo(() => getInstallmentFormDefaults(defaultValues), [defaultValues]);
    return { ...modal, options, initialData };
}

export function useCreateInstallmentDesktop(input: CreateInstallmentModalInput): CreateInstallmentModalProps {
    // O drawer pode ter tomado o lugar de outro: fecha para a lista, não para ele.
    const base = useCreateInstallment(input, useModalHref()(INSTALLMENTS_HREF));
    const steps = useMemo(() => buildInstallmentDesktopSteps(input.options), [input.options]);
    return { ...base, steps };
}

export function useCreateInstallmentMobile(input: CreateInstallmentModalInput): CreateInstallmentModalProps {
    const { initialData, ...base } = useCreateInstallment(input);
    const steps = useMemo(() => buildInstallmentMobileSteps(input.options), [input.options]);
    return { ...base, steps, initialData: useMemo(() => ({ ...initialData, hasCategory: false, hasPaymentMethod: false }), [initialData]) };
}
