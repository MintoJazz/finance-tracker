import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { useArchivedRecurrences } from "@/features/archived-recurrences/hooks/use-archived-recurrences";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import ArchivedRecurrencesViewDesktop from "./desktop";
import ArchivedRecurrencesViewMobile from "./mobile";
import type { ArchivedRecurrencesViewProps } from "./types";

export const ArchivedRecurrencesConfig: AdaptiveConfig<RecurrenceSummary[], ArchivedRecurrencesViewProps> = {
    views: {
        mobile: { hook: useArchivedRecurrences, View: ArchivedRecurrencesViewMobile },
        desktop: { hook: useArchivedRecurrences, View: ArchivedRecurrencesViewDesktop },
    },
};
