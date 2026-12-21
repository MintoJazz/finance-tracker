"use client";

import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { useInstallmentsOverview } from "@/features/installments-overview/hooks/use-installments-overview";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import type { Page } from "@/types/pagination.types";
import type { InstallmentsOverviewDesktopProps } from "../types";

export function useInstallmentsOverviewDesktop(data: Page<InstallmentSummary>): InstallmentsOverviewDesktopProps {
    const { list, ...base } = useInstallmentsOverview();
    const { paginationContext } = usePaginationQueryParams();

    return { ...base, list: { ...list, data, paginationContext } };
}
