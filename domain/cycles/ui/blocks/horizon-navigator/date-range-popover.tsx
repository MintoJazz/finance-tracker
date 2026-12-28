"use client";

import React, { useState } from "react";
import { Calendar as CalendarIcon, ChevronDown } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar, CALENDAR_LOCALE } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverHeader,
    PopoverTitle,
    PopoverTrigger,
} from "@/components/ui/popover";
import { toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import { isPeriodTooLong, PeriodLimitMessage, PeriodShortcuts } from "./period-options";
import type { HorizonPeriodControl } from "./types";

export interface DateRangePopoverProps {
    horizon: MacroHorizonInfo;
    period: HorizonPeriodControl;
    isLoading?: boolean;
    className?: string;
}

export function DateRangePopover({
    horizon,
    period,
    isLoading = false,
    className,
}: DateRangePopoverProps) {
    const { range: dateRange, onSelect: onSelectDateRange, onReset: onResetDateRange, shortcuts, maxDays, lastMonth } = period;
    const [open, setOpen] = useState(false);
    const [tempRange, setTempRange] = useState<DateRange | undefined>(dateRange);
    const [prevDateRange, setPrevDateRange] = useState(dateRange);

    if (dateRange !== prevDateRange) {
        setPrevDateRange(dateRange);
        setTempRange(dateRange);
    }

    const handleOpenChange = (nextOpen: boolean) => {
        setOpen(nextOpen);
        if (nextOpen) {
            setTempRange(dateRange);
        }
    };

    const isTooLong = isPeriodTooLong(tempRange, maxDays);

    const handleApply = () => {
        if (tempRange?.from && tempRange?.to && !isTooLong) {
            onSelectDateRange(tempRange);
            setOpen(false);
        }
    };

    const handleReset = () => {
        onResetDateRange();
        setTempRange(undefined);
        setOpen(false);
    };

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        aria-label="Selecionar período do horizonte"
                        className={cn(
                            "flex-1 min-w-0 justify-center px-3 font-semibold text-sm cursor-pointer select-none h-9 gap-1.5",
                            horizon.isCustom && "text-primary",
                            className
                        )}
                    />
                }
            >
                {isLoading ? (
                    <span className="h-4 w-32 rounded bg-muted/60 animate-pulse" />
                ) : (
                    <>
                        <CalendarIcon className="size-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{horizon.label}</span>
                        <ChevronDown className="size-3.5 text-muted-foreground shrink-0 opacity-70" />
                    </>
                )}
            </PopoverTrigger>

            <PopoverContent
                className="w-auto p-3 flex flex-col gap-3"
                align="center"
            >
                <PopoverHeader className="px-1">
                    <PopoverTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                        Período personalizado
                    </PopoverTitle>
                    <p className="text-xs text-foreground mt-0.5">
                        {tempRange?.from ? (
                            tempRange.to ? (
                                <span className="font-medium">
                                    {formatCivilDate(toCivilString(tempRange.from))} até {formatCivilDate(toCivilString(tempRange.to))}
                                </span>
                            ) : (
                                <span className="text-muted-foreground">
                                    Início: {formatCivilDate(toCivilString(tempRange.from))} (selecione o fim)
                                </span>
                            )
                        ) : (
                            <span className="text-muted-foreground">
                                Selecione o intervalo de datas
                            </span>
                        )}
                    </p>
                </PopoverHeader>

                <PeriodShortcuts shortcuts={shortcuts} onApplied={() => setOpen(false)} className="px-1" />

                <Calendar
                    mode="range"
                    defaultMonth={tempRange?.from ?? new Date()}
                    selected={tempRange}
                    onSelect={setTempRange}
                    numberOfMonths={2}
                    captionLayout="dropdown"
                    endMonth={lastMonth}
                    locale={CALENDAR_LOCALE}
                />

                {isTooLong && <PeriodLimitMessage maxDays={maxDays} />}

                <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2 px-1">
                    {horizon.isCustom ? (
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={handleReset}
                            className="text-muted-foreground hover:text-foreground cursor-pointer text-xs"
                        >
                            Restaurar padrão
                        </Button>
                    ) : (
                        <div />
                    )}

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="xs"
                            onClick={() => setOpen(false)}
                            className="cursor-pointer text-xs"
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="button"
                            variant="default"
                            size="xs"
                            disabled={!tempRange?.from || !tempRange?.to || isTooLong}
                            onClick={handleApply}
                            className="cursor-pointer text-xs"
                        >
                            Aplicar
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
