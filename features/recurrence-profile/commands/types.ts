import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import type { Action } from "@/types/actions.types";

export interface RecurrenceProfileCommandContext {
    item: RecurrenceDetails;
    editHref: string;
    adjustAmountHref: string;
    adjustDeadlinesHref: string;
    onSetActive: (recurrence: RecurrenceDetails, isActive: boolean) => void;
    onArchive: (recurrence: RecurrenceDetails) => void;
    onRestore: (recurrence: RecurrenceDetails) => void;
}

export type RecurrenceProfileCommand = Action<RecurrenceProfileCommandContext>;
