"use client";

import { EyeOff } from "lucide-react";
import { ErrorView } from "@/components/error-view";
import { FilterBarDesktop, TogglePill } from "@/components/filters";
import { useRowDrawer } from "@/components/side-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleItemSideDrawer } from "@/domain/cycles/ui/blocks/cycle-item-drawer/desktop";
import { HorizonNavigatorDesktop } from "@/domain/cycles/ui/blocks/horizon-navigator/desktop";
import { CycleTable } from "@/domain/cycles/ui/components/cycle-table";
import { RECURRENCE_CYCLE_SIDE_COMMANDS } from "@/features/recurrence-profile/commands/cycle";
import { resolveCycleStatusFilter } from "@/features/recurrence-profile/components/cycle-filters";
import type { CyclesSlice } from "./types";

const NO_CYCLES: CycleListItem[] = [];
const getKey = (cycle: CycleListItem) => cycle.from;

/** Período, filtros e ciclos no centro; o ciclo escolhido abre no drawer ao lado. */
export function RecurrenceCyclesDesktop({ cycles }: { cycles: CyclesSlice }) {
    const { data, filters, applyFilters, clearFilters, isPending } = cycles;
    const drawer = useRowDrawer({ items: data?.cycles ?? NO_CYCLES, getKey, basePath: cycles.basePath });

    if (!data) return <ErrorView title="Erro ao carregar ciclos" error="Não foi possível carregar os ciclos." />;
    const { horizon } = data;
    const activeCount = Number(filters.status !== "ALL") + Number(!filters.includeProjected);

    return (
        <>
            <HorizonNavigatorDesktop
                horizon={horizon}
                onPrev={() => cycles.onPrevHorizon(horizon)}
                onNext={() => cycles.onNextHorizon(horizon)}
                isLoading={isPending}
                period={{ range: cycles.dateRange, onSelect: cycles.onSelectDateRange, onReset: cycles.onResetDateRange }}
            />
            <FilterBarDesktop
                filters={[resolveCycleStatusFilter(filters, applyFilters)]}
                activeCount={activeCount}
                hasAny={activeCount > 0}
                // O período tem o próprio "Restaurar padrão", no navegador.
                clear={() => applyFilters({ status: "ALL", includeProjected: true })}
            >
                <TogglePill
                    icon={EyeOff}
                    pressed={!filters.includeProjected}
                    onPressedChange={(isHidden) => applyFilters({ includeProjected: !isHidden })}
                >
                    Ocultar projetados
                </TogglePill>
            </FilterBarDesktop>
            <CycleTable
                items={data.cycles}
                isLoading={isPending}
                hasFilters={cycles.hasAnyFilter}
                onClearFilters={clearFilters}
                onSelectItem={drawer.onOpen}
                isRowActive={drawer.isRowOpen}
            />
            {drawer.item && (
                <CycleItemSideDrawer
                    key={drawer.key}
                    item={drawer.item}
                    title="Ciclo"
                    amountLabel="Valor previsto"
                    actions={RECURRENCE_CYCLE_SIDE_COMMANDS}
                    context={cycles.commandContext}
                    isOpen={drawer.isOpen}
                    onClose={drawer.onClose}
                />
            )}
        </>
    );
}
