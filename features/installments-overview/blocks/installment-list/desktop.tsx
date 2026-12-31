"use client";

import { FilterBarDesktop } from "@/components/filters";
import { INSTALLMENT_SEARCH_PLACEHOLDER } from "@/features/installments-overview/components/filters";
import InstallmentTable from "@/features/installments-overview/components/installment-table";
import type { InstallmentListDesktopSlice } from "./types";

export function InstallmentListDesktop({ list }: { list: InstallmentListDesktopSlice }) {
    const { data, filters } = list;

    return (
        <>
            <FilterBarDesktop {...filters} searchPlaceholder={INSTALLMENT_SEARCH_PLACEHOLDER} />

            <InstallmentTable
                {...list.paginationContext}
                data={data}
                actionContext={list.context}
                isRowActive={list.isInPanel}
                hasFilters={filters.hasAny}
                onClearFilters={filters.clear}
            />

            <p className="text-xs text-muted-foreground">
                Mostrando {data.data.length} de {data.unfilteredTotal} parcelamentos
            </p>
        </>
    );
}
