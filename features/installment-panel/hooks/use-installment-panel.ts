"use client";

import { useMemo } from "react";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_MESSAGES, CLOSE_INSTALLMENT_MESSAGES, DISCARD_INSTALLMENT_MESSAGES, RESTORE_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import { archiveInstallmentAction } from "@/features/archive-installment/actions/archive-installment.action";
import { closeInstallmentAction } from "@/features/close-installment/actions/close-installment.action";
import { previewCloseInstallmentAction } from "@/features/close-installment/actions/preview-close-installment.action";
import { discardInstallmentAction } from "@/features/discard-installment/actions/discard-installment.action";
import type { InstallmentPanelCommandContext } from "@/features/installment-panel/commands/types";
import { restoreInstallmentAction } from "@/features/restore-installment/actions/restore-installment.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useConfirmPreviewedAction } from "@/hooks/use-confirm-previewed-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteModal } from "@/hooks/use-route-modal";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";

const archive = (installment: InstallmentSummary) => archiveInstallmentAction({ id: installment.id });
const restore = (installment: InstallmentSummary) => restoreInstallmentAction({ id: installment.id });
const loadClosePreview = (installment: InstallmentSummary) => previewCloseInstallmentAction({ id: installment.id });
const close = (installment: InstallmentSummary) => closeInstallmentAction({ id: installment.id });
const discard = (installment: InstallmentSummary) => discardInstallmentAction({ id: installment.id });

/** Painel do parcelamento ao lado da lista: fechar volta para ela, com a busca que estava. */
export function useInstallmentPanel(installment: InstallmentSummary) {
    const modalHref = useModalHref();
    const drawer = useRouteModal({ closeTo: modalHref(INSTALLMENTS_HREF) });

    const { context: archiveContext, open: onArchive } = useConfirmAction<InstallmentSummary>({
        action: archive,
        messages: ARCHIVE_INSTALLMENT_MESSAGES,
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
    });

    const commandContext = useMemo<InstallmentPanelCommandContext>(() => {
        const href = (operation: string) => modalHref(`${installmentPanelHref(installment.id)}/${operation}`);

        return {
            item: installment,
            pageHref: installmentHref(installment.id),
            editHref: href("edit"),
            changeCategoryHref: href("change-category"),
            adjustValuesHref: href("adjust-values"),
            adjustDeadlinesHref: href("adjust-deadlines"),
            changeCardHref: href("change-card"),
            onArchive,
            onRestore,
            onClose,
            onDiscard,
        };
    }, [installment, modalHref, onArchive, onRestore, onClose, onDiscard]);

    return { drawer, commandContext, archiveContext, restoreContext, closeContext, closePreview, discardContext };
}
