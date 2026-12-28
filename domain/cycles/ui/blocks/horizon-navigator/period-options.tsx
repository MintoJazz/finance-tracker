"use client";

import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { countCivilDays, toCivilString } from "@/lib/civil-date";
import { cn } from "@/lib/utils";
import type { HorizonPeriodControl } from "./types";

/** O período escolhido passa do limite de quem usa o seletor. */
export function isPeriodTooLong(range: DateRange | undefined, maxDays: number | undefined): boolean {
    if (!maxDays || !range?.from || !range.to) return false;
    return countCivilDays({ from: toCivilString(range.from), to: toCivilString(range.to) }) > maxDays;
}

export function PeriodLimitMessage({ maxDays }: { maxDays: number | undefined }) {
    return (
        <p role="alert" className="text-xs text-destructive">
            Escolha um período de até {maxDays} dias.
        </p>
    );
}

interface PeriodShortcutsProps {
    shortcuts: HorizonPeriodControl["shortcuts"];
    /** Chamado depois de aplicar, para fechar o seletor. */
    onApplied: () => void;
    className?: string;
    buttonClassName?: string;
}

export function PeriodShortcuts({ shortcuts, onApplied, className, buttonClassName }: PeriodShortcutsProps) {
    if (!shortcuts?.length) return null;

    return (
        <div className={cn("flex flex-wrap gap-1.5", className)}>
            {shortcuts.map(({ label, onSelect }) => (
                <Button
                    key={label}
                    type="button"
                    variant="outline"
                    size="xs"
                    className={buttonClassName}
                    onClick={() => {
                        onSelect();
                        onApplied();
                    }}
                >
                    {label}
                </Button>
            ))}
        </div>
    );
}
