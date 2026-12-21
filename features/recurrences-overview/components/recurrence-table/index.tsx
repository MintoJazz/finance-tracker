"use client";

import { DataTable } from "@/components/data-table";
import type { Page } from "@/types/pagination.types";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import {
    RECURRENCE_LIST_ACTIONS,
    type RecurrenceActionContext,
} from "@/modules/recurrences/ui/menu-actions";
import { RECURRENCE_COLUMNS } from "@/features/recurrences-overview/components/recurrence-table/columns";
import EmptyRecurrenceTable from "@/features/recurrences-overview/components/recurrence-table/empty";

interface Props {
    data: Page<RecurrenceSummary>;
    actionContext: RecurrenceActionContext;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    setPage?: (val: number) => void;
    setPageSize?: (val: number) => void;
}

export default function RecurrenceTable({
    data,
    actionContext,
    hasFilters = false,
    onClearFilters,
    setPage,
    setPageSize,
}: Props) {
    if (data.data.length === 0) {
        return (
            <EmptyRecurrenceTable
                hasFilters={hasFilters}
                onClearFilters={onClearFilters}
            />
        );
    }

    return (
        <DataTable
            data={data.data}
            columns={RECURRENCE_COLUMNS}
            rowActions={RECURRENCE_LIST_ACTIONS}
            actionContext={actionContext}
            showHeader={false}
            manualPagination
            pageIndex={data.pageIndex}
            pageSize={data.pageSize}
            pageCount={data.pageCount}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onRowClick={
                actionContext.onView
                    ? (row) => actionContext.onView?.(row.original)
                    : undefined
            }
        />
    );
}

