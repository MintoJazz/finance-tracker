import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import type { Action } from "@/types/actions.types";

export interface RecurrencePanelCommandContext {
    item: RecurrenceDetails;
    pageHref: string;
    editHref: string;
    adjustAmountHref: string;
    adjustDeadlinesHref: string;
    onSetActive: (recurrence: RecurrenceDetails, isActive: boolean) => void;
    onArchive: (recurrence: RecurrenceDetails) => void;
    onRestore: (recurrence: RecurrenceDetails) => void;
}

export type RecurrencePanelCommand = Action<RecurrencePanelCommandContext>;
