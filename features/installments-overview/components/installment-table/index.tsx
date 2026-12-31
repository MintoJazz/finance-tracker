"use client";

import { DataTable } from "@/components/data-table";
import type { Page } from "@/types/pagination.types";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { INSTALLMENT_LIST_COMMANDS } from "@/features/installments-overview/commands/list";
import type { InstallmentListCommandContext } from "@/features/installments-overview/commands/types";
import { INSTALLMENT_COLUMNS } from "./columns";
import EmptyInstallmentTable from "./empty";

interface Props {
    data: Page<InstallmentSummary>;
    actionContext: InstallmentListCommandContext;
    isRowActive?: (installment: InstallmentSummary) => boolean;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    setPage?: (val: number) => void;
    setPageSize?: (val: number) => void;
}

export default function InstallmentTable({
    data,
    actionContext,
    isRowActive,
    hasFilters = false,
    onClearFilters,
    setPage,
    setPageSize,
}: Props) {
    if (data.data.length === 0) {
        return (
            <EmptyInstallmentTable
                hasFilters={hasFilters}
                onClearFilters={onClearFilters}
            />
        );
    }

    return (
        <DataTable
            data={data.data}
            columns={INSTALLMENT_COLUMNS}
            rowActions={INSTALLMENT_LIST_COMMANDS}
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
