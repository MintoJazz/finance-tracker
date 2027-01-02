"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_INSTALLMENT_DIALOG, closeInstallmentDialog, DISCARD_INSTALLMENT_DIALOG, RESTORE_INSTALLMENT_DIALOG } from "@/domain/installments/ui/messages";
import { InstallmentParcelsDesktop } from "@/features/installment-profile/blocks/parcels/desktop";
import { InstallmentProfileHeader } from "@/features/installment-profile/blocks/profile-header/desktop";
import { INSTALLMENT_PROFILE_COMMANDS } from "@/features/installment-profile/commands/profile";
import type { InstallmentProfileProps } from "../types";

export default function InstallmentProfileViewDesktop({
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
        <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
            <InstallmentProfileHeader profile={profile} />
            <InstallmentParcelsDesktop parcels={parcels} />
            <ConfirmDialogDesktop copy={ARCHIVE_INSTALLMENT_DIALOG} {...archiveContext} />
            <ConfirmDialogDesktop copy={RESTORE_INSTALLMENT_DIALOG} {...restoreContext} />
            <ConfirmDialogDesktop copy={closeInstallmentDialog(closePreview)} {...closeContext} />
            <ConfirmDialogDesktop copy={DISCARD_INSTALLMENT_DIALOG} {...discardContext} />
        </div>
    );
}
