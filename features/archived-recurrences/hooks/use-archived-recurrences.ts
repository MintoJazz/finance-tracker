"use client";

import { useMemo } from "react";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RESTORE_RECURRENCE_MESSAGES } from "@/domain/recurrences/ui/messages";
import type { ArchivedRecurrencesViewProps } from "@/features/archived-recurrences/view/types";
import { restoreRecurrenceAction } from "@/features/restore-recurrence/actions/restore-recurrence.action";
import { useConfirmAction } from "@/hooks/use-confirm-action";

const restore = (recurrence: RecurrenceSummary) => restoreRecurrenceAction({ id: recurrence.id });

/** Desktop e mobile só diferem no diálogo: os dois usam este hook. */
export function useArchivedRecurrences(items: RecurrenceSummary[]): ArchivedRecurrencesViewProps {
    const { context: restoreContext, open: onRestore } = useConfirmAction<RecurrenceSummary>({
        action: restore,
        messages: RESTORE_RECURRENCE_MESSAGES,
    });

    const context = useMemo(() => ({ onRestore }), [onRestore]);

    return { list: { items, context }, restoreContext };
}
