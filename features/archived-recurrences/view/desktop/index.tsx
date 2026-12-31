"use client";

import { ConfirmDialogDesktop } from "@/components/confirm-dialog/desktop";
import { RESTORE_RECURRENCE_DIALOG } from "@/domain/recurrences/ui/messages";
import { ArchivedRecurrenceList } from "@/features/archived-recurrences/components/archived-recurrence-list";
import { EmptyArchivedRecurrences } from "@/features/archived-recurrences/components/empty-archived-recurrences";
import type { ArchivedRecurrencesViewProps } from "../types";

export default function ArchivedRecurrencesViewDesktop({ list, restoreContext }: ArchivedRecurrencesViewProps) {
  return (
    <>
      {list.items.length > 0 ? <ArchivedRecurrenceList {...list} /> : <EmptyArchivedRecurrences />}
      <ConfirmDialogDesktop copy={RESTORE_RECURRENCE_DIALOG} {...restoreContext} />
    </>
  );
}
