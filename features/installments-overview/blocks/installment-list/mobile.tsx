"use client";

import { useState } from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { InstallmentMobileList } from "@/domain/installments/ui/blocks/installment-mobile-list";
import EmptyInstallmentList from "@/features/installments-overview/components/empty-installment-list";
import { InstallmentFilterDrawer } from "@/features/installments-overview/components/filter-drawer";
import { InstallmentFilter } from "@/features/installments-overview/components/filter-fields";
import { LoadMoreFooter } from "@/features/installments-overview/components/load-more-footer";
import { InstallmentSearchBar } from "@/features/installments-overview/components/search-bar";
import { INSTALLMENT_LIST_COMMANDS } from "@/features/installments-overview/commands/list";
import type { InstallmentListMobileSlice } from "./types";

export function InstallmentListMobile({ list }: { list: InstallmentListMobileSlice }) {
    const { items, unfilteredTotal, filterContext } = list;
    const [isFilterOpen, setIsFilterOpen] = useState(false);

    return (
        <>
            <div className="flex flex-col gap-3 px-4">
                <InstallmentSearchBar
                    value={filterContext.filters.q}
                    onChange={(q) => filterContext.applyFilters({ q })}
                    onOpenFilters={() => setIsFilterOpen(true)}
                    activeFilterCount={filterContext.activeFilterCount}
                />

                <FilterBadgesCarousel
                    items={filterContext.activeFilterBadges}
                    onClearAll={filterContext.clearFilters}
                    count={{ shown: items.length, total: unfilteredTotal }}
                />
            </div>

            <InstallmentMobileList
                items={items}
                actions={INSTALLMENT_LIST_COMMANDS}
                context={list.context}
                empty={
                    <div className="px-4">
                        <EmptyInstallmentList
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

            <InstallmentFilterDrawer
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filterContext.filters}
                onApply={filterContext.applyFilters}
                onClear={filterContext.clearFilters}
            >
                <InstallmentFilter.Status />
                <InstallmentFilter.Type />
            </InstallmentFilterDrawer>
        </>
    );
}
