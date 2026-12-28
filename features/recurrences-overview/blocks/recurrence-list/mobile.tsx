"use client";

import { useState } from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { RecurrenceMobileList } from "@/domain/recurrences/ui/blocks/recurrence-mobile-list";
import { RECURRENCE_LIST_COMMANDS } from "@/features/recurrences-overview/commands/list";
import { EmptyRecurrenceList } from "@/features/recurrences-overview/components/empty-recurrence-list";
import { RecurrenceFilterDrawer } from "@/features/recurrences-overview/components/filter-drawer";
import { RecurrenceFilter } from "@/features/recurrences-overview/components/filter-fields";
import { LoadMoreFooter } from "@/features/recurrences-overview/components/load-more-footer";
import { RecurrenceSearchBar } from "@/features/recurrences-overview/components/search-bar";
import type { RecurrenceListMobileSlice } from "./types";

export function RecurrenceListMobile({ list }: { list: RecurrenceListMobileSlice }) {
    const { items, filterContext } = list;
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    return (
        <>
            <div className="flex flex-col gap-3 px-4">
                <RecurrenceSearchBar
                    value={filterContext.filters.q}
                    onChange={(q) => filterContext.applyFilters({ q })}
                    onOpenFilters={() => setIsFilterOpen(true)}
                    activeFilterCount={filterContext.activeFilterCount}
                />
                <FilterBadgesCarousel
                    items={filterContext.activeFilterBadges}
                    onClearAll={filterContext.clearFilters}
                    count={{ shown: items.length, total: list.unfilteredTotal }}
                />
            </div>

            <RecurrenceMobileList
                items={items}
                actions={RECURRENCE_LIST_COMMANDS}
                context={list.context}
                empty={
                    <div className="px-4">
                        <EmptyRecurrenceList
                            hasFilters={filterContext.hasAnyFilter}
                            onClearFilters={filterContext.clearAllFilters}
                        />
                    </div>
                }
            />

            <LoadMoreFooter
                hasItems={items.length > 0}
                hasMore={list.hasMore}
                isLoadingMore={list.isLoadingMore}
                sentinelRef={list.sentinelRef}
            />

            <RecurrenceFilterDrawer
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filterContext.filters}
                onApply={filterContext.applyFilters}
                onClear={filterContext.clearFilters}
            >
                <RecurrenceFilter.Direction />
                <RecurrenceFilter.Status />
                <RecurrenceFilter.Frequency />
            </RecurrenceFilterDrawer>
        </>
    );
}
