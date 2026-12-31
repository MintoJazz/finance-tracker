"use client";

import { useMemo } from "react";
import { useItemPanel, useUnsavedGuard } from "@/components/side-drawer";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { RECURRENCE_FILTERS } from "@/features/recurrences-overview/components/filters";
import { useRecurrencesOverview } from "@/features/recurrences-overview/hooks/use-recurrences-overview";
import { RecurrenceUrlFiltersSchema } from "@/features/recurrences-overview/schemas/list-recurrences.schema";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { RECURRENCES_HREF, recurrencePanelHref } from "@/lib/routes";
import type { Page } from "@/types/pagination.types";
import type { RecurrencesOverviewDesktopProps } from "../types";

const PAGE_PARAM = ["page"];

/** No desktop, ver uma recorrência abre o painel ao lado da lista, em vez da página. */
export function useRecurrencesOverviewDesktop(data: Page<RecurrenceSummary>): RecurrencesOverviewDesktopProps {
    const { list, commandContext, archiveContext } = useRecurrencesOverview();
    const { openPanel, isInPanel } = useItemPanel({ listHref: RECURRENCES_HREF, panelHref: recurrencePanelHref });
    const { paginationContext } = usePaginationQueryParams({ basePath: RECURRENCES_HREF });
    const filters = useUrlFilters({
        schema: RecurrenceUrlFiltersSchema,
        filters: RECURRENCE_FILTERS,
        basePath: RECURRENCES_HREF,
        guard: useUnsavedGuard(),
        resetParams: PAGE_PARAM,
    });

    const context = useMemo(() => ({ ...list.context, onView: openPanel }), [list.context, openPanel]);

    return { list: { context, data, filters, isInPanel, paginationContext }, commandContext, archiveContext };
}
