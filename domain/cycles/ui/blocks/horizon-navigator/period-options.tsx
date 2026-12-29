"use client";

import { useEffect, useRef } from "react";
import { CalendarDays, Clock } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { OptionPills } from "@/components/option-pills";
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
}

/** Períodos prontos no seletor do desktop. */
export function PeriodShortcuts({ shortcuts, onApplied, className }: PeriodShortcutsProps) {
    if (!shortcuts?.length) return null;

    return (
        <div className={cn("flex flex-wrap gap-1.5", className)}>
            {shortcuts.map(({ label, onSelect }) => (
                <Button
                    key={label}
                    type="button"
                    variant="outline"
                    size="xs"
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

interface PeriodPillsProps extends PeriodShortcutsProps {
    /** As datas do calendário já não são as aplicadas: nenhum atalho aparece marcado. */
    isEdited: boolean;
}

/** Períodos prontos no rodapé da gaveta (mobile), em uma linha de pílulas. */
export function PeriodPills({ shortcuts = [], onApplied, isEdited, className }: PeriodPillsProps) {
    const ref = useRef<HTMLDivElement>(null);

    // Ao abrir, o atalho marcado pode estar fora da parte visível da linha.
    useEffect(() => {
        const row = ref.current;
        const active = row?.querySelector<HTMLElement>("[aria-pressed=true]");
        if (row && active) row.scrollLeft = active.offsetLeft - row.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    }, []);

    return (
        <OptionPills
            ref={ref}
            options={shortcuts.map(({ label, isActive }) => ({
                key: label,
                label,
                icon: CalendarDays,
                active: isActive && !isEdited,
            }))}
            onSelect={(key) => {
                shortcuts.find(({ label }) => label === key)?.onSelect();
                onApplied();
            }}
            label="Atalhos:"
            labelIcon={Clock}
            ariaLabel="Períodos prontos"
            className={className}
        />
    );
}
