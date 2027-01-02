"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_INSTALLMENT_DIALOG, closeInstallmentDialog, DISCARD_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { InstallmentListDesktop } from "@/features/installments-overview/blocks/installment-list/desktop";
import { INSTALLMENTS_OVERVIEW_COMMANDS } from "@/features/installments-overview/commands/overview";
import type { InstallmentsOverviewDesktopProps } from "../types";

export default function InstallmentsOverviewViewDesktop({
    list,
    commandContext,
    archiveContext,
    closeContext,
    closePreview,
    discardContext,
}: InstallmentsOverviewDesktopProps) {
    useGlobalActions(INSTALLMENTS_OVERVIEW_COMMANDS, { context: commandContext });

    return (
        <div className="mx-auto flex w-full max-w-[816px] flex-col gap-5 px-6 py-4">
            <InstallmentListDesktop list={list} />
            <ConfirmDialogDesktop copy={ARCHIVE_INSTALLMENT_DIALOG} {...archiveContext} />
            <ConfirmDialogDesktop copy={closeInstallmentDialog(closePreview)} {...closeContext} />
            <ConfirmDialogDesktop copy={DISCARD_INSTALLMENT_DIALOG} {...discardContext} />
        </div>
    );
}
