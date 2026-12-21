import type { FilterBadgeOption } from "@/components/filter-badges-carousel";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { Page } from "@/types/pagination.types";
import type { ArchiveRecurrenceModalProps } from "@/modules/recurrences/ui/views/archive-recurrence-modal/types";
import type { RecurrenceActionContext } from "@/domain/recurrences/ui/blocks/recurrence-drawer";
import type { RecurrenceFilterValues } from "@/features/recurrences-overview/components/filter-fields";
import type { RecurrenceFilterBadgeKey } from "@/features/recurrences-overview/hooks/use-recurrence-filters";

export interface RecurrencePaginationContext {
    setPage: (val: number) => void;
    setPageSize: (val: number) => void;
}

export interface RecurrenceOverviewSharedProps {
    actionsMenuContext: RecurrenceActionContext;
    archiveContext: ArchiveRecurrenceModalProps;
    onAddClick: () => void;
    filters: RecurrenceFilterValues;
    activeFilterCount: number;
    hasAnyFilter: boolean;
    activeFilterBadges: FilterBadgeOption<RecurrenceFilterBadgeKey>[];
    applyFilters: (newFilters: Partial<RecurrenceFilterValues>) => void;
    clearFilters: () => void;
    clearAllFilters: () => void;
    isFilterOpen: boolean;
    setIsFilterOpen: (open: boolean) => void;
}

export interface RecurrenceOverviewProps extends RecurrenceOverviewSharedProps {
    data: Page<RecurrenceSummary>;
    paginationContext: RecurrencePaginationContext;
}

export interface MobileRecurrenceOverviewProps
    extends RecurrenceOverviewSharedProps {
    items: RecurrenceSummary[];
    total: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    loadMore: () => void;
    sentinelRef: (node: HTMLDivElement | null) => void;
}

