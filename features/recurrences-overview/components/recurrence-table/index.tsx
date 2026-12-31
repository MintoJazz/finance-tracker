"use client";

import { DataTable } from "@/components/data-table";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type {
    RecurrenceListCommand,
    RecurrenceListCommandContext,
} from "@/features/recurrences-overview/commands/types";
import type { Page } from "@/types/pagination.types";
import { RECURRENCE_COLUMNS } from "./columns";
import { EmptyRecurrenceTable } from "./empty";

interface Props {
    data: Page<RecurrenceSummary>;
    actions: RecurrenceListCommand[];
    actionContext: RecurrenceListCommandContext;
    isRowActive?: (recurrence: RecurrenceSummary) => boolean;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    setPage?: (val: number) => void;
    setPageSize?: (val: number) => void;
}

export function RecurrenceTable({
    data,
    actions,
    actionContext,
    isRowActive,
    hasFilters = false,
    onClearFilters,
    setPage,
    setPageSize,
}: Props) {
    if (data.data.length === 0) {
        return <EmptyRecurrenceTable hasFilters={hasFilters} onClearFilters={onClearFilters} />;
    }

    return (
        <DataTable
            data={data.data}
            columns={RECURRENCE_COLUMNS}
            rowActions={actions}
            actionContext={actionContext}
            showHeader={false}
            manualPagination
            pageIndex={data.pageIndex}
            pageSize={data.pageSize}
            pageCount={data.pageCount}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            isRowActive={isRowActive}
            onRowClick={(row) => actionContext.onView(row.original)}
        />
    );
}
