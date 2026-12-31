import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { RecurrencesOverviewBase } from "@/features/recurrences-overview/hooks/use-recurrences-overview";
import type { UseRecurrenceFiltersReturn } from "@/features/recurrences-overview/hooks/use-recurrence-filters";
import type { Page } from "@/types/pagination.types";
import type { FiltersControl } from "@/types/url-filters.types";

export type RecurrenceListBaseSlice = RecurrencesOverviewBase["list"];

export interface RecurrenceListDesktopSlice extends RecurrenceListBaseSlice {
    data: Page<RecurrenceSummary>;
    filters: FiltersControl;
    /** Recorrência com o painel aberto ao lado. */
    isInPanel: (recurrence: RecurrenceSummary) => boolean;
    paginationContext: {
        setPage: (page: number) => void;
        setPageSize: (pageSize: number) => void;
    };
}

export interface RecurrenceListMobileSlice extends RecurrenceListBaseSlice {
    items: RecurrenceSummary[];
    filterContext: UseRecurrenceFiltersReturn;
    unfilteredTotal: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    sentinelRef: (node: HTMLDivElement | null) => void;
}
