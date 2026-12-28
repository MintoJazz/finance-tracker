"use client";

import { useState } from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { InstallmentFilter } from "@/features/installments-overview/components/filter-fields";
import { InstallmentFilterModal } from "@/features/installments-overview/components/filter-modal";
import InstallmentTable from "@/features/installments-overview/components/installment-table";
import { InstallmentSearchBar } from "@/features/installments-overview/components/search-bar";
import type { InstallmentListDesktopSlice } from "./types";

export function InstallmentListDesktop({ list }: { list: InstallmentListDesktopSlice }) {
    const { data, filterContext } = list;
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    return (
        <>
            <header className="flex items-center justify-between gap-3">
                <InstallmentSearchBar
                    value={filterContext.filters.q}
                    onChange={(q) => filterContext.applyFilters({ q })}
                    onOpenFilters={() => setIsFilterOpen(true)}
                    activeFilterCount={filterContext.activeFilterCount}
                />
            </header>

            <FilterBadgesCarousel
                items={filterContext.activeFilterBadges}
                onClearAll={filterContext.clearFilters}
                count={{ shown: data.data.length, total: data.unfilteredTotal }}
            />

            <InstallmentTable
                {...list.paginationContext}
                data={data}
                actionContext={list.context}
                hasFilters={filterContext.hasAnyFilter}
                onClearFilters={filterContext.clearAllFilters}
            />

            <InstallmentFilterModal
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filterContext.filters}
                onApply={filterContext.applyFilters}
                onClear={filterContext.clearFilters}
            >
                <InstallmentFilter.Status />
                <InstallmentFilter.Type />
            </InstallmentFilterModal>
        </>
    );
}
