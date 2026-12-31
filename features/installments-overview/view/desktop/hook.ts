"use client";

import { useMemo } from "react";
import { useItemPanel, useUnsavedGuard } from "@/components/side-drawer";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { INSTALLMENT_FILTERS } from "@/features/installments-overview/components/filters";
import { useInstallmentsOverview } from "@/features/installments-overview/hooks/use-installments-overview";
import { InstallmentUrlFiltersSchema } from "@/features/installments-overview/schemas/list-installments.schema";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { INSTALLMENTS_HREF, installmentPanelHref } from "@/lib/routes";
import type { Page } from "@/types/pagination.types";
import type { InstallmentsOverviewDesktopProps } from "../types";

const PAGE_PARAM = ["page"];

/** No desktop, ver um parcelamento abre o painel ao lado da lista, em vez da página. */
export function useInstallmentsOverviewDesktop(data: Page<InstallmentSummary>): InstallmentsOverviewDesktopProps {
    const { list, ...base } = useInstallmentsOverview();
    const { openPanel, isInPanel } = useItemPanel({ listHref: INSTALLMENTS_HREF, panelHref: installmentPanelHref });
    const { paginationContext } = usePaginationQueryParams({ basePath: INSTALLMENTS_HREF });
    const filters = useUrlFilters({
        schema: InstallmentUrlFiltersSchema,
        filters: INSTALLMENT_FILTERS,
        basePath: INSTALLMENTS_HREF,
        guard: useUnsavedGuard(),
        resetParams: PAGE_PARAM,
    });

    const context = useMemo(() => ({ ...list.context, onView: openPanel }), [list.context, openPanel]);

    return { list: { context, data, filters, isInPanel, paginationContext }, ...base };
}
