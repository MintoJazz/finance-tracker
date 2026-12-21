import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { ArchivedRecurrenceListContext } from "@/features/archived-recurrences/commands/list";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ArchivedRecurrencesViewProps {
    list: {
        items: RecurrenceSummary[];
        context: ArchivedRecurrenceListContext;
    };
    restoreContext: ConfirmDialogContext;
}
