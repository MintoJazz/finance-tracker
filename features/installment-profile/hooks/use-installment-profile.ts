"use client";

import { useRouter } from "next/navigation";
import { useMemo, useTransition } from "react";
import { useBreadcrumbLabel } from "@/components/header";
import { useUnsavedGuard } from "@/components/side-drawer";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_MESSAGES, CLOSE_INSTALLMENT_MESSAGES, DISCARD_INSTALLMENT_MESSAGES, RESTORE_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import { archiveInstallmentAction } from "@/features/archive-installment/actions/archive-installment.action";
import { closeInstallmentAction } from "@/features/close-installment/actions/close-installment.action";
import { previewCloseInstallmentAction } from "@/features/close-installment/actions/preview-close-installment.action";
import { discardInstallmentAction } from "@/features/discard-installment/actions/discard-installment.action";
import type { InstallmentProfileCommandContext } from "@/features/installment-profile/commands/types";
import type { InstallmentProfileInput } from "@/features/installment-profile/view/types";
import { restoreInstallmentAction } from "@/features/restore-installment/actions/restore-installment.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useConfirmPreviewedAction } from "@/hooks/use-confirm-previewed-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { INSTALLMENTS_HREF, installmentHref } from "@/lib/routes";

const archive = (installment: InstallmentSummary) => archiveInstallmentAction({ id: installment.id });
const restore = (installment: InstallmentSummary) => restoreInstallmentAction({ id: installment.id });
const loadClosePreview = (installment: InstallmentSummary) => previewCloseInstallmentAction({ id: installment.id });
const close = (installment: InstallmentSummary) => closeInstallmentAction({ id: installment.id });
const discard = (installment: InstallmentSummary) => discardInstallmentAction({ id: installment.id });

export function useInstallmentProfile({ installment, cycles, cyclesError }: InstallmentProfileInput) {
    const router = useRouter();
    const modalHref = useModalHref();
    const [isLoading, startTransition] = useTransition();
    const guard = useUnsavedGuard();
    const href = installmentHref(installment.id);

    useBreadcrumbLabel("installmentProfile", installment.name);

    const { context: archiveContext, open: onArchive } = useConfirmAction<InstallmentSummary>({
        action: archive,
        messages: ARCHIVE_INSTALLMENT_MESSAGES,
        onSuccess: () => router.replace(INSTALLMENTS_HREF),
    });
    const { context: restoreContext, open: onRestore } = useConfirmAction<InstallmentSummary>({
        action: restore,
        messages: RESTORE_INSTALLMENT_MESSAGES,
    });
    const { context: closeContext, open: onClose, preview: closePreview } = useConfirmPreviewedAction({
        loadPreview: loadClosePreview,
        action: close,
        messages: CLOSE_INSTALLMENT_MESSAGES,
    });
    const { context: discardContext, open: onDiscard } = useConfirmAction<InstallmentSummary>({
        action: discard,
        messages: DISCARD_INSTALLMENT_MESSAGES,
        onSuccess: () => router.replace(INSTALLMENTS_HREF),
    });

    const commandContext = useMemo<InstallmentProfileCommandContext>(
        () => ({
            item: installment,
            editHref: modalHref(`${href}/edit`),
            changeCategoryHref: modalHref(`${href}/change-category`),
            adjustValuesHref: modalHref(`${href}/adjust-values`),
            adjustDeadlinesHref: modalHref(`${href}/adjust-deadlines`),
            changeCardHref: modalHref(`${href}/change-card`),
            onArchive,
            onRestore,
            onClose,
            onDiscard,
        }),
        [installment, modalHref, href, onArchive, onRestore, onClose, onDiscard],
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

    return { profile: installment, parcels, commandContext, archiveContext, restoreContext, closeContext, closePreview, discardContext };
}

export type InstallmentProfileBase = ReturnType<typeof useInstallmentProfile>;
