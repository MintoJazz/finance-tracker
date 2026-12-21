import type {
    InstallmentListDesktopSlice,
    InstallmentListMobileSlice,
} from "@/features/installments-overview/blocks/installment-list/types";
import type { InstallmentsOverviewBase } from "@/features/installments-overview/hooks/use-installments-overview";

type OverviewSlices = Omit<InstallmentsOverviewBase, "list">;

export interface InstallmentsOverviewDesktopProps extends OverviewSlices {
    list: InstallmentListDesktopSlice;
}

export interface InstallmentsOverviewMobileProps extends OverviewSlices {
    list: InstallmentListMobileSlice;
}
