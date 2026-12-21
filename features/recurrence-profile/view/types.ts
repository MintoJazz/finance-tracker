import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrenceProfileBase } from "@/features/recurrence-profile/hooks/use-recurrence-profile";
import type { RecurrenceCycles } from "@/features/recurrence-profile/use-cases/get-recurrence-cycles.use-case";

export interface RecurrenceProfileInput {
    profile: RecurrenceDetails;
    cycles: RecurrenceCycles | null;
}

export type RecurrenceProfileProps = RecurrenceProfileBase;
