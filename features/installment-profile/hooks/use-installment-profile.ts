"use client";

import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import { useUnsavedGuard } from "@/components/side-drawer";
import type { InstallmentProfileCommandContext } from "@/features/installment-profile/commands/types";
import type { InstallmentProfileInput } from "@/features/installment-profile/view/types";
import { useModalHref } from "@/hooks/use-modal-href";
import { installmentHref } from "@/lib/routes";

export function useInstallmentProfile({ installment, cycles, cyclesError }: InstallmentProfileInput) {
    const router = useRouter();
    const modalHref = useModalHref();
    const [isLoading, startTransition] = useTransition();
    const guard = useUnsavedGuard();
    const href = installmentHref(installment.id);

    useBreadcrumbLabel("installmentProfile", installment.name);

    const commandContext = useMemo<InstallmentProfileCommandContext>(
        () => ({
            item: installment,
            editHref: modalHref(`${href}/edit`),
            changeCategoryHref: modalHref(`${href}/change-category`),
            adjustValuesHref: modalHref(`${href}/adjust-values`),
            adjustDeadlinesHref: modalHref(`${href}/adjust-deadlines`),
            changeCardHref: modalHref(`${href}/change-card`),
        }),
        [installment, modalHref, href],
    );

    const parcels = {
        data: cycles,
        error: cyclesError,
        isLoading,
        /** Endereço da página, sobre a qual os drawers abrem. */
        basePath: href,
        // O horizonte fica na URL e a página traz as parcelas dele (DIR-FE-007).
        onNavigateOffset: (offset: number) =>
            guard(() => startTransition(() => router.replace(`${href}?offset=${offset}`, { scroll: false }))),
    };

    return { profile: installment, parcels, commandContext };
}

export type InstallmentProfileBase = ReturnType<typeof useInstallmentProfile>;
