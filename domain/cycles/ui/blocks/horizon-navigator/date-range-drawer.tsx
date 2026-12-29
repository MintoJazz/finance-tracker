"use client";

import React, { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Calendar, CALENDAR_LOCALE } from "@/components/ui/calendar";
import {
    Drawer,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import { isPeriodTooLong, PeriodLimitMessage, PeriodPills } from "./period-options";
import type { HorizonPeriodControl } from "./types";

export interface DateRangeDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    period: HorizonPeriodControl;
}

export function DateRangeDrawer({
    open,
    onOpenChange,
    period,
}: DateRangeDrawerProps) {
    const { range: dateRange, onSelect: onSelectDateRange, onReset: onResetDateRange, shortcuts, maxDays, lastMonth } = period;
    const [tempRange, setTempRange] = useState<DateRange | undefined>(dateRange);
    const [prevOpen, setPrevOpen] = useState(open);
    const [prevDateRange, setPrevDateRange] = useState(dateRange);

    if (open !== prevOpen || dateRange !== prevDateRange) {
        setPrevOpen(open);
        setPrevDateRange(dateRange);
        if (open) {
            setTempRange(dateRange);
        }
    }

    const isTooLong = isPeriodTooLong(tempRange, maxDays);

    const handleApply = () => {
        if (tempRange?.from && tempRange?.to && !isTooLong) {
            onSelectDateRange(tempRange);
            onOpenChange(false);
        }
    };

    const handleClear = () => {
        onResetDateRange();
        setTempRange(undefined);
        onOpenChange(false);
    };

    return (
        <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
            <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-calc(var(--drawer-inset,0px)*2))] max-h-[calc(100dvh-calc(var(--drawer-inset,0px)*2))]">
                <DrawerHeader>
                    <DrawerTitle>Filtrar por período</DrawerTitle>
                    <DrawerDescription>
                        {tempRange?.from ? (
                            tempRange.to ? (
                                <span className="text-foreground font-medium">
                                    {formatCivilDate(toCivilString(tempRange.from))} a {formatCivilDate(toCivilString(tempRange.to))}
                                </span>
                            ) : (
                                <span>A partir de {formatCivilDate(toCivilString(tempRange.from))} (selecione o fim)</span>
                            )
                        ) : (
                            <span>Selecione a data inicial e final para os ciclos.</span>
                        )}
                    </DrawerDescription>
                </DrawerHeader>

                <div className="flex flex-col items-center gap-4 px-4 py-2 min-h-0 overflow-y-auto">
                    <Calendar
                        mode="range"
                        defaultMonth={tempRange?.from ?? new Date()}
                        selected={tempRange}
                        onSelect={setTempRange}
                        numberOfMonths={1}
                        captionLayout="dropdown"
                        endMonth={lastMonth}
                        locale={CALENDAR_LOCALE}
                        className="bg-transparent p-0 [--cell-size:--spacing(9)]"
                    />
                    {isTooLong && <PeriodLimitMessage maxDays={maxDays} />}
                </div>

                <DrawerFooter className="gap-2 border-t pt-2.5">
                    <PeriodPills
                        shortcuts={shortcuts}
                        onApplied={() => onOpenChange(false)}
                        isEdited={tempRange !== dateRange}
                    />
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClear}
                            className="flex-1 cursor-pointer"
                        >
                            Limpar
                        </Button>
                        <Button
                            type="button"
                            disabled={!tempRange?.from || !tempRange?.to || isTooLong}
                            onClick={handleApply}
                            className="flex-1 cursor-pointer"
                        >
                            Aplicar período
                        </Button>
                    </div>
                </DrawerFooter>
            </DrawerContent>
        </Drawer>
    );
}
