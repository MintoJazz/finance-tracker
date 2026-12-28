"use client";

import { useState } from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RECURRENCE_LIST_COMMANDS } from "@/features/recurrences-overview/commands/list";
import { RecurrenceFilter } from "@/features/recurrences-overview/components/filter-fields";
import { RecurrenceFilterModal } from "@/features/recurrences-overview/components/filter-modal";
import { RecurrenceTable } from "@/features/recurrences-overview/components/recurrence-table";
import { RecurrenceSearchBar } from "@/features/recurrences-overview/components/search-bar";
import type { RecurrenceListDesktopSlice } from "./types";

export function RecurrenceListDesktop({ list }: { list: RecurrenceListDesktopSlice }) {
    const { data, filterContext } = list;
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    return (
        <>
            <header className="flex items-center justify-between gap-3">
                <RecurrenceSearchBar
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

            <RecurrenceTable
                {...list.paginationContext}
                data={data}
                actions={RECURRENCE_LIST_COMMANDS}
                actionContext={list.context}
                hasFilters={filterContext.hasAnyFilter}
                onClearFilters={filterContext.clearAllFilters}
            />

            <RecurrenceFilterModal
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filterContext.filters}
                onApply={filterContext.applyFilters}
                onClear={filterContext.clearFilters}
            >
                <RecurrenceFilter.Direction />
                <RecurrenceFilter.Status />
                <RecurrenceFilter.Frequency />
            </RecurrenceFilterModal>
        </>
    );
}
