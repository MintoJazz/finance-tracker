"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { undoCyclePaymentDialog } from "@/domain/cycles/ui/messages";
import { ARCHIVE_RECURRENCE_DIALOG, RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceCyclesDesktop } from "@/features/recurrence-profile/blocks/cycles/desktop";
import { RecurrenceProfileHeader } from "@/features/recurrence-profile/blocks/profile-header/desktop";
import { RECURRENCE_PROFILE_COMMANDS } from "@/features/recurrence-profile/commands/profile";
import type { RecurrenceProfileProps } from "../types";

export default function RecurrenceProfileViewDesktop({
    profile,
    cycles,
    commandContext,
    archiveContext,
    restoreContext,
    undoPaymentContext,
}: RecurrenceProfileProps) {
    useGlobalActions(RECURRENCE_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
            <RecurrenceProfileHeader profile={profile} />
            <RecurrenceCyclesDesktop cycles={cycles} />
            <ConfirmDialogDesktop copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
            <ConfirmDialogDesktop copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
            <ConfirmDialogDesktop copy={undoCyclePaymentDialog("RECURRENCE", profile.direction)} {...undoPaymentContext} />
        </div>
    );
}
