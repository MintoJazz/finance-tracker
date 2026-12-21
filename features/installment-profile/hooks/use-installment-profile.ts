"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useBreadcrumbLabel } from "@/components/header";
import { useModalHref } from "@/hooks/use-modal-href";
import { installmentHref } from "@/lib/routes";
import type { InstallmentProfileInput, InstallmentProfileProps } from "@/features/installment-profile/view/types";

export function useInstallmentProfile(input: InstallmentProfileInput): InstallmentProfileProps {
    const router = useRouter();
    const modalHref = useModalHref();
    const [isLoadingCycles, startTransition] = useTransition();
    const [isVisible, setIsVisible] = useState(true);
    const href = installmentHref(input.installment.id);

    useBreadcrumbLabel("installmentProfile", input.installment.name);

    const openModal = (segment: string) => router.push(modalHref(`${href}/${segment}`));

    return {
        ...input,
        actionContext: {
            onEdit: () => openModal("edit"),
            onChangeCategory: () => openModal("change-category"),
            onAdjustValues: () => openModal("adjust-values"),
            onAdjustDeadlines: () => openModal("adjust-deadlines"),
            onChangeCard: () => openModal("change-card"),
        },
        isLoadingCycles,
        // O horizonte fica na URL e a página traz as parcelas dele (DIR-FE-007).
        onNavigateOffset: (offset) =>
            startTransition(() => router.replace(`${href}?offset=${offset}`, { scroll: false })),
        isVisible,
        onToggleVisibility: () => setIsVisible((visible) => !visible),
    };
}
