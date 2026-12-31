"use client";

import { useMemo } from "react";
import { planInstallmentArchive } from "@/domain/installments/core/installment-archive-plan";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { ARCHIVE_INSTALLMENT_MESSAGES } from "@/domain/installments/ui/messages";
import { archiveInstallmentAction } from "@/features/archive-installment/actions/archive-installment.action";
import type { InstallmentPanelCommandContext } from "@/features/installment-panel/commands/types";
import { useConfirmAction } from "@/hooks/use-confirm-action";
import { useModalHref } from "@/hooks/use-modal-href";
import { useRouteModal } from "@/hooks/use-route-modal";
import { INSTALLMENTS_HREF, installmentHref, installmentPanelHref } from "@/lib/routes";

const archive = (installment: InstallmentSummary) => archiveInstallmentAction({ id: installment.id });

/** Painel do parcelamento ao lado da lista: fechar volta para ela, com a busca que estava. */
export function useInstallmentPanel(installment: InstallmentSummary) {
    const modalHref = useModalHref();
    const drawer = useRouteModal({ closeTo: modalHref(INSTALLMENTS_HREF) });

    const { context: archiveContext, open: onArchive } = useConfirmAction<InstallmentSummary>({
        action: archive,
        messages: ARCHIVE_INSTALLMENT_MESSAGES,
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
        };
    }, [installment, modalHref, onArchive]);

    return { drawer, commandContext, archiveContext, archiveCounts: planInstallmentArchive(installment) };
}
