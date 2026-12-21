"use client";

import { useGlobalActions } from "@/components/global-actions";
import { Loader2 } from "lucide-react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RecurrenceFilter } from "@/features/recurrences-overview/components/filter-fields";
import { RecurrenceFilterDrawer } from "@/features/recurrences-overview/components/filter-drawer";
import { RecurrenceSearchBar } from "@/features/recurrences-overview/components/search-bar";
import RecurrenceList from "@/domain/recurrences/ui/blocks/recurrence-mobile-list";
import { RECURRENCE_OVERVIEW_ACTIONS } from "@/modules/recurrences/ui/menu-actions";
import { ArchiveRecurrenceModalViewMobile } from "@/modules/recurrences/ui/views/archive-recurrence-modal";
import type { MobileRecurrenceOverviewProps } from "@/features/recurrences-overview/view/types";

export default function RecurrencesOverviewViewMobile({
    items,
    total,
    hasMore,
    isLoadingMore,
    sentinelRef,
    actionsMenuContext,
    archiveContext,
    onAddClick,
    filters,
    activeFilterCount,
    hasAnyFilter,
    activeFilterBadges,
    applyFilters,
    clearFilters,
    clearAllFilters,
    isFilterOpen,
    setIsFilterOpen,
}: MobileRecurrenceOverviewProps) {
    useGlobalActions(RECURRENCE_OVERVIEW_ACTIONS, {
        context: { onCreate: onAddClick },
    });

    return (
        <div className="flex w-full flex-col gap-3 py-4 pb-12">
            <div className="flex flex-col gap-3 px-4">
                <RecurrenceSearchBar
                    value={filters.q}
                    onChange={(q) => applyFilters({ q })}
                    onOpenFilters={() => setIsFilterOpen(true)}
                    activeFilterCount={activeFilterCount}
                />

                <FilterBadgesCarousel
                    items={activeFilterBadges}
                    onClearAll={clearFilters}
                    count={{ shown: items.length, total }}
                />
            </div>

            <RecurrenceList
                data={items}
                actionContext={actionsMenuContext}
                hasFilters={hasAnyFilter}
                onClearFilters={clearAllFilters}
            />

            {hasMore && (
                <div
                    ref={sentinelRef}
                    className="flex w-full items-center justify-center py-4 px-4"
                >
                    {isLoadingMore && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Loader2 className="size-4 animate-spin text-primary" />
                            <span>Carregando mais recorrências...</span>
                        </div>
                    )}
                </div>
            )}

            {!hasMore && items.length > 0 && (
                <p className="text-center text-xs text-muted-foreground py-2 px-4">
                    Todas as recorrências foram carregadas
                </p>
            )}

            <RecurrenceFilterDrawer
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filters}
                onApply={applyFilters}
                onClear={clearFilters}
            >
                <RecurrenceFilter.Direction />
                <RecurrenceFilter.Status />
                <RecurrenceFilter.Frequency />
            </RecurrenceFilterDrawer>

            <ArchiveRecurrenceModalViewMobile {...archiveContext} />
        </div>
    );
}

