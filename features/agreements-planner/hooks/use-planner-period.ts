"use client";

import { useMemo } from "react";
import type { DateRange } from "react-day-picker";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { HorizonNavigatorProps } from "@/domain/cycles/ui/blocks/horizon-navigator/types";
import {
    MAX_PLANNER_PERIOD_DAYS,
    type PlannerFilters,
} from "@/features/agreements-planner/schemas/planner-search-params.schema";
import { addCivilDays, fromDateString, shiftCivilRange, toCivilString } from "@/lib/civil-date";

const SHORTCUT_DAYS = [30, 60, 90];

/** Até onde o calendário deixa planejar. */
const CALENDAR_YEARS_AHEAD = 5;

interface Options {
    values: Partial<PlannerFilters>;
    patch: (changes: Partial<PlannerFilters>) => void;
    horizon: MacroHorizonInfo;
    isPending: boolean;
}

/** Período na URL: um mês por vez ou um intervalo próprio, que anda pela quantidade de dias dele. */
export function usePlannerPeriod({ values, patch, horizon, isPending }: Options): HorizonNavigatorProps {
    const { from, to, offset } = values;

    return useMemo(() => {
        const custom = from && to ? { from, to } : null;
        const goToMonth = (offset: number) => patch({ offset: offset || undefined, from: undefined, to: undefined });
        const goToRange = (range: { from: string; to: string }) => patch({ ...range, offset: undefined });
        const nextDays = (days: number) => {
            const today = toCivilString(new Date());
            return { from: today, to: addCivilDays(today, days - 1) };
        };
        const onSelect = (range: DateRange | undefined) => {
            if (range?.from && range.to) goToRange({ from: toCivilString(range.from), to: toCivilString(range.to) });
        };

        return {
            horizon,
            isLoading: isPending,
            onPrev: () => (custom ? goToRange(shiftCivilRange(custom, -1)) : goToMonth(horizon.prevOffset)),
            onNext: () => (custom ? goToRange(shiftCivilRange(custom, 1)) : goToMonth(horizon.nextOffset)),
            period: {
                range: custom ? { from: fromDateString(custom.from), to: fromDateString(custom.to) } : undefined,
                onSelect,
                onReset: () => goToMonth(0),
                lastMonth: new Date(new Date().getFullYear() + CALENDAR_YEARS_AHEAD, 11),
                maxDays: MAX_PLANNER_PERIOD_DAYS,
                shortcuts: [
                    { label: "Este mês", isActive: !custom && !offset, onSelect: () => goToMonth(0) },
                    ...SHORTCUT_DAYS.map((days) => {
                        const range = nextDays(days);
                        return {
                            label: `Próximos ${days} dias`,
                            isActive: custom?.from === range.from && custom.to === range.to,
                            onSelect: () => goToRange(nextDays(days)),
                        };
                    }),
                ],
            },
        };
    }, [from, to, offset, patch, horizon, isPending]);
}
