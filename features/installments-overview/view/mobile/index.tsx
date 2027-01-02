"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_INSTALLMENT_DIALOG, closeInstallmentDialog, DISCARD_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { InstallmentListMobile } from "@/features/installments-overview/blocks/installment-list/mobile";
import { INSTALLMENTS_OVERVIEW_COMMANDS } from "@/features/installments-overview/commands/overview";
import type { InstallmentsOverviewMobileProps } from "../types";

export default function InstallmentsOverviewViewMobile({
    list,
    commandContext,
    archiveContext,
    closeContext,
    closePreview,
    discardContext,
}: InstallmentsOverviewMobileProps) {
    useGlobalActions(INSTALLMENTS_OVERVIEW_COMMANDS, { context: commandContext });

    return (
        <div className="flex w-full flex-col gap-3 py-4 pb-12">
            <InstallmentListMobile list={list} />
            <ConfirmDialogMobile copy={ARCHIVE_INSTALLMENT_DIALOG} {...archiveContext} />
            <ConfirmDialogMobile copy={closeInstallmentDialog(closePreview)} {...closeContext} />
            <ConfirmDialogMobile copy={DISCARD_INSTALLMENT_DIALOG} {...discardContext} />
        </div>
    );
}
