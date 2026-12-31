"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { useGlobalActions } from "@/components/global-actions";
import { undoCyclePaymentDialog } from "@/domain/cycles/ui/messages";
import { ARCHIVE_RECURRENCE_DIALOG, RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { RecurrenceCyclesDesktop } from "@/features/recurrence-profile/blocks/cycles/desktop";
import { RecurrenceProfileCardBlock } from "@/features/recurrence-profile/blocks/profile-card";
import { RECURRENCE_PROFILE_COMMANDS } from "@/features/recurrence-profile/commands/profile";
import { RecurrenceCycleSidebarFilter } from "@/features/recurrence-profile/components/cycle-filter-sidebar";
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
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    <RecurrenceCyclesDesktop cycles={cycles} />
                </main>

                <aside className="w-full flex flex-col gap-5 lg:sticky lg:top-20 min-w-0">
                    <RecurrenceProfileCardBlock profile={profile} className="border-0 shadow-none rounded-none">
                        <div className="border-t border-border/40 mx-4 sm:mx-4.5" />
                        <div className="px-4 sm:px-4.5 pb-4 pt-3">
                            <RecurrenceCycleSidebarFilter
                                filters={cycles.filters}
                                onApply={cycles.applyFilters}
                                onClear={cycles.clearFilters}
                            />
                        </div>
                    </RecurrenceProfileCardBlock>
                </aside>
            </div>

            <ConfirmDialogDesktop copy={ARCHIVE_RECURRENCE_DIALOG} {...archiveContext} />
            <ConfirmDialogDesktop copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
            <ConfirmDialogDesktop copy={undoCyclePaymentDialog("RECURRENCE", profile.direction)} {...undoPaymentContext} />
        </div>
    );
}
