import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { Action } from "@/types/actions.types";

export interface RecurrencesOverviewCommandContext {
    createHref: string;
    archivedHref: string;
}

export interface RecurrenceListCommandContext {
    onView: (recurrence: RecurrenceSummary) => void;
    editHref: (recurrence: RecurrenceSummary) => string;
    adjustAmountHref: (recurrence: RecurrenceSummary) => string;
    adjustDeadlinesHref: (recurrence: RecurrenceSummary) => string;
    onSetActive: (recurrence: RecurrenceSummary, isActive: boolean) => void;
    onArchive: (recurrence: RecurrenceSummary) => void;
}

export type RecurrenceListItemCommandContext = RecurrenceListCommandContext & { item: RecurrenceSummary };

export type RecurrencesOverviewCommand = Action<RecurrencesOverviewCommandContext>;
export type RecurrenceListCommand = Action<RecurrenceListItemCommandContext>;
