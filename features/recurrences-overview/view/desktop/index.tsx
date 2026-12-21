"use client";

import { useGlobalActions } from "@/components/global-actions";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RecurrenceFilter } from "@/features/recurrences-overview/components/filter-fields";
import { RecurrenceFilterModal } from "@/features/recurrences-overview/components/filter-modal";
import { RecurrenceSearchBar } from "@/features/recurrences-overview/components/search-bar";
import RecurrenceTable from "@/features/recurrences-overview/components/recurrence-table";
import { RECURRENCE_OVERVIEW_ACTIONS } from "@/modules/recurrences/ui/menu-actions";
import { ArchiveRecurrenceModalViewDesktop } from "@/modules/recurrences/ui/views/archive-recurrence-modal";
import type { RecurrenceOverviewProps } from "@/features/recurrences-overview/view/types";

export default function RecurrencesOverviewViewDesktop({
    data,
    actionsMenuContext,
    archiveContext,
    onAddClick,
    paginationContext,
    filters,
    activeFilterCount,
    hasAnyFilter,
    activeFilterBadges,
    applyFilters,
    clearFilters,
    clearAllFilters,
    isFilterOpen,
    setIsFilterOpen,
}: RecurrenceOverviewProps) {
    useGlobalActions(RECURRENCE_OVERVIEW_ACTIONS, {
        context: { onCreate: onAddClick },
    });

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 p-4 md:p-8">
            <header className="flex items-center justify-between gap-3">
                <RecurrenceSearchBar
                    value={filters.q}
                    onChange={(q) => applyFilters({ q })}
                    onOpenFilters={() => setIsFilterOpen(true)}
                    activeFilterCount={activeFilterCount}
                />
            </header>

            <FilterBadgesCarousel
                items={activeFilterBadges}
                onClearAll={clearFilters}
                count={{ shown: data.data.length, total: data.total }}
            />

            <RecurrenceTable
                {...paginationContext}
                data={data}
                actionContext={actionsMenuContext}
                hasFilters={hasAnyFilter}
                onClearFilters={clearAllFilters}
            />

            <RecurrenceFilterModal
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filters}
                onApply={applyFilters}
                onClear={clearFilters}
            >
                <RecurrenceFilter.Direction />
                <RecurrenceFilter.Status />
                <RecurrenceFilter.Frequency />
            </RecurrenceFilterModal>

            <ArchiveRecurrenceModalViewDesktop {...archiveContext} />
        </div>
    );
}

