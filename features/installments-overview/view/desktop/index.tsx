"use client";

import { useGlobalActions } from "@/components/global-actions";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { InstallmentFilter } from "@/features/installments-overview/components/filter-fields";
import { InstallmentFilterModal } from "@/features/installments-overview/components/filter-modal";
import { InstallmentSearchBar } from "@/features/installments-overview/components/search-bar";
import InstallmentTable from "@/features/installments-overview/components/installment-table";
import { INSTALLMENT_OVERVIEW_ACTIONS } from "@/modules/installments/ui/menu-actions";
import { ArchiveInstallmentModalViewDesktop } from "@/modules/installments/ui/views/archive-installment-modal";
import type { InstallmentOverviewProps } from "@/features/installments-overview/view/types";

export default function InstallmentsOverviewViewDesktop({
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
}: InstallmentOverviewProps) {
    useGlobalActions(INSTALLMENT_OVERVIEW_ACTIONS, {
        context: { onCreate: onAddClick },
    });

    return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 p-4 md:p-8">
            <header className="flex items-center justify-between gap-3">
                <InstallmentSearchBar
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

            <InstallmentTable
                {...paginationContext}
                data={data}
                actionContext={actionsMenuContext}
                hasFilters={hasAnyFilter}
                onClearFilters={clearAllFilters}
            />

            <InstallmentFilterModal
                open={isFilterOpen}
                onOpenChange={setIsFilterOpen}
                filters={filters}
                onApply={applyFilters}
                onClear={clearFilters}
            >
                <InstallmentFilter.Status />
                <InstallmentFilter.Type />
            </InstallmentFilterModal>

            <ArchiveInstallmentModalViewDesktop {...archiveContext} />
        </div>
    );
}
