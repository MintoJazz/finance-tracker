import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrencesOverviewBase } from "@/features/recurrences-overview/hooks/use-recurrences-overview";
import type { Page } from "@/types/pagination.types";

export type RecurrenceListBaseSlice = RecurrencesOverviewBase["list"];

export interface RecurrenceListDesktopSlice extends RecurrenceListBaseSlice {
    data: Page<RecurrenceSummary>;
    paginationContext: {
        setPage: (page: number) => void;
        setPageSize: (pageSize: number) => void;
    };
}

export interface RecurrenceListMobileSlice extends RecurrenceListBaseSlice {
    items: RecurrenceSummary[];
    unfilteredTotal: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    sentinelRef: (node: HTMLDivElement | null) => void;
}
