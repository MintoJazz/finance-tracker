"use client";

import { useState } from "react";
import { ErrorView } from "@/components/error-view";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemActionsDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer";
import { HorizonNavigatorMobile } from "@/domain/cycles/ui/blocks/horizon-navigator/mobile";
import { CycleList } from "@/domain/cycles/ui/components/cycle-list";
import { RECURRENCE_CYCLE_COMMANDS } from "@/features/recurrence-profile/commands/cycle";
import { RecurrenceCycleFilterDrawer } from "@/features/recurrence-profile/components/cycle-filter-drawer";
import type { CyclesSlice } from "./types";

export function RecurrenceCyclesMobile({ cycles }: { cycles: CyclesSlice }) {
    const [activeCycle, setActiveCycle] = useState<CycleListItem | null>(null);
    const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
    const { data, activeFilterBadges, clearFilters, isPending } = cycles;

    if (!data) {
        return (
            <div className="p-4">
                <ErrorView title="Erro ao carregar ciclos" error="Não foi possível carregar os ciclos." />
            </div>
        );
    }
    const { horizon } = data;

    return (
        <>
            <div className="w-full">
                <HorizonNavigatorMobile
                    horizon={horizon}
                    onPrev={() => cycles.onPrevHorizon(horizon)}
                    onNext={() => cycles.onNextHorizon(horizon)}
                    isLoading={isPending}
                    period={{ range: cycles.dateRange, onSelect: cycles.onSelectDateRange, onReset: cycles.onResetDateRange }}
                    onOpenFilters={() => setIsFilterDrawerOpen(true)}
                    activeFilterCount={cycles.activeFilterCount}
                />
            </div>

            {activeFilterBadges.length > 0 && (
                <div className="w-full px-4 py-2.5">
                    <FilterBadgesCarousel items={activeFilterBadges} onClearAll={clearFilters} />
                </div>
            )}

            <div className="w-full">
                <CycleList
                    items={data.cycles}
                    isLoading={isPending}
                    hasFilters={cycles.hasAnyFilter}
                    onClearFilters={clearFilters}
                    onSelectItem={setActiveCycle}
                />
            </div>

            <CycleItemActionsDrawer
                item={activeCycle}
                actions={RECURRENCE_CYCLE_COMMANDS}
                context={cycles.commandContext}
                amountLabel="Valor previsto"
                onOpenChange={(open) => {
                    if (!open) setActiveCycle(null);
                }}
            />

            <RecurrenceCycleFilterDrawer
                open={isFilterDrawerOpen}
                onOpenChange={setIsFilterDrawerOpen}
                filters={cycles.filters}
                onApply={cycles.applyFilters}
                onClear={clearFilters}
            />
        </>
    );
}
