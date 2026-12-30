"use client";

import { ErrorView } from "@/components/error-view";
import { FilterBadgesCarousel } from "@/components/filter-badges-carousel";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import { RECURRENCE_CYCLE_COMMANDS } from "@/features/recurrence-profile/commands/cycle";
import type { CyclesSlice } from "./types";

export function RecurrenceCyclesDesktop({ cycles }: { cycles: CyclesSlice }) {
    const { data, activeFilterBadges, clearFilters, isPending } = cycles;

    if (!data) return <ErrorView title="Erro ao carregar ciclos" error="Não foi possível carregar os ciclos." />;
    const { horizon } = data;

    return (
        <>
            <HorizonNavigatorDesktop
                horizon={horizon}
                onPrev={() => cycles.onPrevHorizon(horizon)}
                onNext={() => cycles.onNextHorizon(horizon)}
                isLoading={isPending}
                period={{ range: cycles.dateRange, onSelect: cycles.onSelectDateRange, onReset: cycles.onResetDateRange }}
            />

            <div className="min-w-0 w-full flex flex-col gap-3 mt-1">
                {activeFilterBadges.length > 0 && (
                    <div className="w-full mb-1">
                        <FilterBadgesCarousel items={activeFilterBadges} onClearAll={clearFilters} />
                    </div>
                )}
                <CycleTable
                    items={data.cycles}
                    rowActions={RECURRENCE_CYCLE_COMMANDS}
                    actionContext={cycles.commandContext}
                    isLoading={isPending}
                    hasFilters={activeFilterBadges.length > 0}
                    onClearFilters={clearFilters}
                />
            </div>
        </>
    );
}
