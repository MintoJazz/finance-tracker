"use client";

import { useState } from "react";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { MobileList } from "@/components/mobile-list";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import EmptyInstallmentList from "@/features/installments-overview/components/empty-installment-list";
import { InstallmentFilterDrawer } from "@/features/installments-overview/components/filter-drawer";
import { InstallmentFilter } from "@/features/installments-overview/components/filter-fields";
import { InstallmentActionsDrawer } from "@/features/installments-overview/components/installment-drawer";
import InstallmentListItem from "@/features/installments-overview/components/installment-row";
import { LoadMoreFooter } from "@/features/installments-overview/components/load-more-footer";
import { InstallmentSearchBar } from "@/features/installments-overview/components/search-bar";
import type { InstallmentListMobileSlice } from "./types";

export function InstallmentListMobile({ list }: { list: InstallmentListMobileSlice }) {
    const { items, unfilteredTotal, filterContext } = list;
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [activeInstallment, setActiveInstallment] = useState<InstallmentSummary | null>(null);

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

            {items.length === 0 ? (
                <div className="px-4">
                    <EmptyInstallmentList
                        hasFilters={filterContext.hasAnyFilter}
                        onClearFilters={filterContext.clearAllFilters}
                    />
                </div>
            ) : (
                <MobileList>
                    {items.map((installment) => (
                        <InstallmentListItem
                            key={installment.id}
                            installment={installment}
                            onSelect={() => setActiveInstallment(installment)}
                        />
                    ))}

                    <InstallmentActionsDrawer
                        open={Boolean(activeInstallment)}
                        onOpenChange={(open) => {
                            if (!open) setActiveInstallment(null);
                        }}
                        installment={activeInstallment}
                        context={list.context}
                        trigger={null}
                    />
                </MobileList>
            )}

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
