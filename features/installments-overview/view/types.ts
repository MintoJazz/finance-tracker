import type { FilterBadgeOption } from "@/components/filter-badges-carousel";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { Page } from "@/types/pagination.types";
import type { InstallmentActionContext } from "@/features/installments-overview/components/installment-drawer";
import type { InstallmentFilterValues } from "@/features/installments-overview/components/filter-fields";
import type { InstallmentFilterBadgeKey } from "@/features/installments-overview/hooks/use-installment-filters";
import type { ArchiveInstallmentModalProps } from "@/modules/installments/ui/views/archive-installment-modal";

export interface InstallmentPaginationContext {
    setPage: (val: number) => void;
    setPageSize: (val: number) => void;
}

export interface InstallmentOverviewSharedProps {
    actionsMenuContext: InstallmentActionContext;
    archiveContext: ArchiveInstallmentModalProps;
    onAddClick: () => void;
    filters: InstallmentFilterValues;
    activeFilterCount: number;
    hasAnyFilter: boolean;
    activeFilterBadges: FilterBadgeOption<InstallmentFilterBadgeKey>[];
    applyFilters: (newFilters: Partial<InstallmentFilterValues>) => void;
    clearFilters: () => void;
    clearAllFilters: () => void;
    isFilterOpen: boolean;
    setIsFilterOpen: (open: boolean) => void;
}

export interface InstallmentOverviewProps
    extends InstallmentOverviewSharedProps {
    data: Page<InstallmentSummary>;
    paginationContext: InstallmentPaginationContext;
}

export interface MobileInstallmentOverviewProps
    extends InstallmentOverviewSharedProps {
    items: InstallmentSummary[];
    total: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    loadMore: () => void;
    sentinelRef: (node: HTMLDivElement | null) => void;
}
