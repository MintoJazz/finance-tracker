"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_INSTALLMENT_DIALOG, closeInstallmentDialog, DISCARD_INSTALLMENT_DIALOG, RESTORE_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { InstallmentParcelsMobile } from "@/features/installment-profile/blocks/parcels/mobile";
import { InstallmentProfileCardBlock } from "@/features/installment-profile/blocks/profile-card";
import { INSTALLMENT_PROFILE_COMMANDS } from "@/features/installment-profile/commands/profile";
import type { InstallmentProfileProps } from "../types";

export default function InstallmentProfileViewMobile({
    profile,
    parcels,
    commandContext,
    archiveContext,
    restoreContext,
    closeContext,
    closePreview,
    discardContext,
}: InstallmentProfileProps) {
    useGlobalActions(INSTALLMENT_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="w-full flex flex-col divide-y divide-border/60 pb-12">
            <InstallmentProfileCardBlock profile={profile} className="rounded-none border-0 shadow-none" />
            <InstallmentParcelsMobile parcels={parcels} />
            <ConfirmDialogMobile copy={ARCHIVE_INSTALLMENT_DIALOG} {...archiveContext} />
            <ConfirmDialogMobile copy={RESTORE_INSTALLMENT_DIALOG} {...restoreContext} />
            <ConfirmDialogMobile copy={closeInstallmentDialog(closePreview)} {...closeContext} />
            <ConfirmDialogMobile copy={DISCARD_INSTALLMENT_DIALOG} {...discardContext} />
        </div>
    );
}
