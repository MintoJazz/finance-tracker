import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { InstallmentsOverviewBase } from "@/features/installments-overview/hooks/use-installments-overview";
import type { UseInstallmentFiltersReturn } from "@/features/installments-overview/hooks/use-installment-filters";
import type { Page } from "@/types/pagination.types";
import type { FiltersControl } from "@/types/url-filters.types";

export type InstallmentListBaseSlice = InstallmentsOverviewBase["list"];

export interface InstallmentListDesktopSlice extends InstallmentListBaseSlice {
    data: Page<InstallmentSummary>;
    filters: FiltersControl;
    /** Parcelamento com o painel aberto ao lado. */
    isInPanel: (installment: InstallmentSummary) => boolean;
    paginationContext: {
        setPage: (page: number) => void;
        setPageSize: (pageSize: number) => void;
    };
}

export interface InstallmentListMobileSlice extends InstallmentListBaseSlice {
    items: InstallmentSummary[];
    filterContext: UseInstallmentFiltersReturn;
    unfilteredTotal: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    sentinelRef: (node: HTMLDivElement | null) => void;
}
