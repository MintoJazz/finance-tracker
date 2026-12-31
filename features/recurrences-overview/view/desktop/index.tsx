"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { ARCHIVE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceListDesktop } from "@/features/recurrences-overview/blocks/recurrence-list/desktop";
import { RECURRENCES_OVERVIEW_COMMANDS } from "@/features/recurrences-overview/commands/overview";
import type { RecurrencesOverviewDesktopProps } from "../types";

export default function RecurrencesOverviewViewDesktop({
    list,
    commandContext,
    archiveContext,
}: RecurrencesOverviewDesktopProps) {
    useGlobalActions(RECURRENCES_OVERVIEW_COMMANDS, { context: commandContext });

    return (
        <div className="mx-auto flex w-full max-w-[816px] flex-col gap-5 px-6 py-4">
            <RecurrenceListDesktop list={list} />
            <ConfirmDialogDesktop copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
        </div>
    );
}
