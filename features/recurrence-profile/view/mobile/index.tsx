"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { undoCyclePaymentDialog } from "@/domain/cycles/ui/messages";
import { ARCHIVE_RECURRENCE_DIALOG, RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceCyclesMobile } from "@/features/recurrence-profile/blocks/cycles/mobile";
import { RecurrenceProfileCardBlock } from "@/features/recurrence-profile/blocks/profile-card";
import { RECURRENCE_PROFILE_COMMANDS } from "@/features/recurrence-profile/commands/profile";
import type { RecurrenceProfileProps } from "../types";

export default function RecurrenceProfileViewMobile({
    profile,
    cycles,
    commandContext,
    archiveContext,
    restoreContext,
    undoPaymentContext,
}: RecurrenceProfileProps) {
    useGlobalActions(RECURRENCE_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="w-full flex flex-col divide-y divide-border/60 pb-12">
            <RecurrenceProfileCardBlock profile={profile} className="rounded-none border-0 shadow-none pb-3" />
            <RecurrenceCyclesMobile cycles={cycles} />
            <ConfirmDialogMobile copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
            <ConfirmDialogMobile copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
            <ConfirmDialogMobile copy={undoCyclePaymentDialog("RECURRENCE", profile.direction)} {...undoPaymentContext} />
        </div>
    );
}
