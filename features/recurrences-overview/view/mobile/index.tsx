"use client";

import { ConfirmDialogMobile } from "@/components/confirm-dialog/mobile";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceListMobile } from "@/features/recurrences-overview/blocks/recurrence-list/mobile";
import { RECURRENCES_OVERVIEW_COMMANDS } from "@/features/recurrences-overview/commands/overview";
import type { RecurrencesOverviewMobileProps } from "../types";

export default function RecurrencesOverviewViewMobile({
    list,
    commandContext,
    archiveContext,
}: RecurrencesOverviewMobileProps) {
    useGlobalActions(RECURRENCES_OVERVIEW_COMMANDS, { context: commandContext });

    return (
        <div className="flex w-full flex-col gap-3 py-4 pb-12">
            <RecurrenceListMobile list={list} />
            <ConfirmDialogMobile copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
        </div>
    );
}
