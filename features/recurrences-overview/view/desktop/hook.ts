"use client";

import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { useRecurrencesOverview } from "@/features/recurrences-overview/hooks/use-recurrences-overview";
import { usePaginationQueryParams } from "@/hooks/use-pagination-query-params";
import type { Page } from "@/types/pagination.types";
import type { RecurrencesOverviewDesktopProps } from "../types";

export function useRecurrencesOverviewDesktop(data: Page<RecurrenceSummary>): RecurrencesOverviewDesktopProps {
    const { list, commandContext, archiveContext } = useRecurrencesOverview();
    const { paginationContext } = usePaginationQueryParams();

    return { list: { ...list, data, paginationContext }, commandContext, archiveContext };
}
