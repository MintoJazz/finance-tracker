"use client";

import React, { createContext, useContext, useMemo } from "react";
import { DateRange } from "react-day-picker";
import { X } from "lucide-react";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DateRangePicker } from "@/components/form/date-picker/date-range";
import {
    BadgeCarousel,
    BadgeCarouselContent,
    BadgeCarouselControls,
} from "@/components/form/carousel";
import type { MovementEntryType } from "@/domain/movements/models/movement-entry.schema";
import type { MovementTypeOption } from "@/domain/movements/models/movement-list-item.schema";
import { MOVEMENT_DIRECTION_THEMES } from "../themes/movement-direction";

export interface MovementFilterValues {
    q?: string;
    from?: string;
    to?: string;
    direction?: "CREDIT" | "DEBIT";
    types?: MovementEntryType[];
    includeReversed?: boolean;
}

export interface MovementFilterContextValue {
    values: MovementFilterValues;
    onChange: (updates: Partial<MovementFilterValues>) => void;
    onReset?: () => void;
    /** Tipos que a conta exibida aceita, com o rótulo dela (vêm do backend). */
    typeOptions: readonly MovementTypeOption[];
}

export const MovementFilterContext = createContext<MovementFilterContextValue | null>(null);

export function useMovementFilter() {
    const context = useContext(MovementFilterContext);
    if (!context) {
        throw new Error("useMovementFilter deve ser usado dentro de um MovementFilter.");
    }
    return context;
}

export interface MovementFilterRootProps<
    TFilters extends MovementFilterValues = MovementFilterValues,
> {
    values: TFilters;
    onChange: (updates: Partial<TFilters>) => void;
    onReset?: () => void;
    typeOptions?: readonly MovementTypeOption[];
    children: React.ReactNode;
    className?: string;
}

export function MovementFilterRoot<
    TFilters extends MovementFilterValues = MovementFilterValues,
>({
    values,
    onChange,
    onReset,
    typeOptions = [],
    children,
    className,
}: MovementFilterRootProps<TFilters>) {
    const contextValue = useMemo<MovementFilterContextValue>(
        () => ({
            values,
            onChange: onChange as (updates: Partial<MovementFilterValues>) => void,
            onReset,
            typeOptions,
        }),
        [values, onChange, onReset, typeOptions]
    );

    return (
        <MovementFilterContext.Provider value={contextValue}>
            <div className={cn("flex flex-col gap-4 text-sm", className)}>
                {children}
            </div>
        </MovementFilterContext.Provider>
    );
}

export function MovementFilterDirection({ className }: { className?: string }) {
    const { values, onChange } = useMovementFilter();

    const handleDirectionChange = (val: string) => {
        if (val === "CREDIT" || val === "DEBIT") {
            onChange({ direction: val });
        } else {
            onChange({ direction: undefined });
        }
    };

    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <span className="text-xs font-medium text-muted-foreground">Direção</span>
            <ToggleGroup
                variant="outline"
                value={values.direction ? [values.direction] : ["ALL"]}
                onValueChange={(val: string[]) => {
                    const next = val.at(-1) ?? "ALL";
                    handleDirectionChange(next);
                }}
                className="w-full grid grid-cols-3"
            >
                {(
                    Object.entries(MOVEMENT_DIRECTION_THEMES) as [
                        string,
                        { label: string },
                    ][]
                ).map(([key, { label }]) => (
                    <ToggleGroupItem
                        key={key}
                        value={key}
                        className="text-xs h-7 justify-center"
                    >
                        {label}
                    </ToggleGroupItem>
                ))}
            </ToggleGroup>
        </div>
    );
}

/** A URL pode trazer qualquer texto: o que não for data civil fica fora do calendário. */
function toPickerDate(value: string | undefined): Date | undefined {
    return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? civilToLocalMidnight(value) : undefined;
}

export function MovementFilterDateRange({ className }: { className?: string }) {
    const { values, onChange } = useMovementFilter();

    const handleDateRangeChange = (range: DateRange | undefined) => {
        onChange({
            from: range?.from ? toCivilString(range.from) : undefined,
            to: range?.to ? toCivilString(range.to) : undefined,
        });
    };

    const dateRange: DateRange | undefined =
        values.from || values.to
            ? { from: toPickerDate(values.from), to: toPickerDate(values.to) }
            : undefined;

    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <span className="text-xs font-medium text-muted-foreground">Período</span>
            <DateRangePicker value={dateRange} onChange={handleDateRangeChange} />
        </div>
    );
}

export function MovementFilterTypes({ className }: { className?: string }) {
    const { values, onChange, typeOptions } = useMovementFilter();

    if (typeOptions.length === 0) return null;

    return (
        <div className={cn("flex flex-col gap-1.5", className)}>
            <BadgeCarousel<MovementEntryType>
                options={typeOptions.map((opt) => ({ value: opt.value, label: opt.label }))}
                value={values.types}
                onChange={(types) =>
                    onChange({ types: types && types.length > 0 ? types : undefined })
                }
                multiple
            >
                <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">
                        Tipos de Movimentação
                    </span>
                    <BadgeCarouselControls className="hidden md:flex" />
                </div>
                <BadgeCarouselContent />
            </BadgeCarousel>
        </div>
    );
}

export function MovementFilterResetButton({ className }: { className?: string }) {
    const { values, onReset } = useMovementFilter();

    const hasActiveFilters = Boolean(
        (values.q && values.q.trim().length > 0) ||
            values.from ||
            values.to ||
            values.direction ||
            (values.types && values.types.length > 0)
    );

    if (!onReset || !hasActiveFilters) {
        return null;
    }

    return (
        <div className={cn("pt-1", className)}>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onReset}
                className="text-xs text-muted-foreground hover:text-foreground h-8 w-full gap-1.5"
            >
                <X className="size-3.5" />
                Limpar todos os filtros
            </Button>
        </div>
    );
}

export const MovementFilter = Object.assign(MovementFilterRoot, {
    Direction: MovementFilterDirection,
    DateRange: MovementFilterDateRange,
    Types: MovementFilterTypes,
    ResetButton: MovementFilterResetButton,
});
