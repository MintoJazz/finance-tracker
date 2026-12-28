import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { InstallmentsOverviewBase } from "@/features/installments-overview/hooks/use-installments-overview";
import type { Page } from "@/types/pagination.types";

export type InstallmentListBaseSlice = InstallmentsOverviewBase["list"];

export interface InstallmentListDesktopSlice extends InstallmentListBaseSlice {
    data: Page<InstallmentSummary>;
    paginationContext: {
        setPage: (page: number) => void;
        setPageSize: (pageSize: number) => void;
    };
}

export interface InstallmentListMobileSlice extends InstallmentListBaseSlice {
    items: InstallmentSummary[];
    unfilteredTotal: number;
    hasMore: boolean;
    isLoadingMore: boolean;
    sentinelRef: (node: HTMLDivElement | null) => void;
}
