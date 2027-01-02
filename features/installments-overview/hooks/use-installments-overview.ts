"use client";

import { useRouter } from "next/navigation";
import { useMemo } from "react";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_MESSAGES, CLOSE_INSTALLMENT_MESSAGES, DISCARD_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import { archiveInstallmentAction } from "@/features/archive-installment/actions/archive-installment.action";
import { closeInstallmentAction } from "@/features/close-installment/actions/close-installment.action";
import { previewCloseInstallmentAction } from "@/features/close-installment/actions/preview-close-installment.action";
import { discardInstallmentAction } from "@/features/discard-installment/actions/discard-installment.action";
import type {
    InstallmentListCommandContext,
    InstallmentsOverviewCommandContext,
} from "@/features/installments-overview/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useConfirmPreviewedAction } from "@/hooks/use-confirm-previewed-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { INSTALLMENTS_HREF, installmentHref } from "@/lib/routes";

const archive = (installment: InstallmentSummary) => archiveInstallmentAction({ id: installment.id });
const loadClosePreview = (installment: InstallmentSummary) => previewCloseInstallmentAction({ id: installment.id });
const close = (installment: InstallmentSummary) => closeInstallmentAction({ id: installment.id });
const discard = (installment: InstallmentSummary) => discardInstallmentAction({ id: installment.id });

/** O que desktop e mobile têm em comum: comandos e confirmações. */
export function useInstallmentsOverview() {
    const router = useRouter();
    const modalHref = useModalHref();

    const { context: archiveContext, open: onArchive } = useConfirmAction<InstallmentSummary>({
        action: archive,
        messages: ARCHIVE_INSTALLMENT_MESSAGES,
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

    const commandContext = useMemo<InstallmentsOverviewCommandContext>(
        () => ({ createHref: modalHref(`${INSTALLMENTS_HREF}/create`), archivedHref: modalHref(`${INSTALLMENTS_HREF}/archived`) }),
        [modalHref],
    );

    const listCommandContext = useMemo<InstallmentListCommandContext>(() => {
        const href = (installment: InstallmentSummary, operation: string) =>
            modalHref(`${installmentHref(installment.id)}/${operation}`);

        return {
            onView: (installment) => router.push(installmentHref(installment.id)),
            editHref: (installment) => href(installment, "edit"),
            changeCategoryHref: (installment) => href(installment, "change-category"),
            adjustValuesHref: (installment) => href(installment, "adjust-values"),
            adjustDeadlinesHref: (installment) => href(installment, "adjust-deadlines"),
            changeCardHref: (installment) => href(installment, "change-card"),
            onArchive,
            onClose,
            onDiscard,
        };
    }, [router, modalHref, onArchive, onClose, onDiscard]);

    return { list: { context: listCommandContext }, commandContext, archiveContext, closeContext, closePreview, discardContext };
}

export type InstallmentsOverviewBase = ReturnType<typeof useInstallmentsOverview>;
