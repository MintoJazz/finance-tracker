"use client";

import { ArrowUpDown, CalendarRange, Check, Shapes } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { Calendar, CALENDAR_LOCALE } from "@/components/ui/calendar";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { MovementEntryType } from "@/domain/movements/models/movement-entry.schema";
import type { MovementTypeOption } from "@/domain/movements/models/movement-list-item.schema";
import { civilToLocalMidnight, toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";
import type { ResolvedFilter } from "@/types/url-filters.types";
import { MOVEMENT_DIRECTION_THEMES } from "../themes/movement-direction";
import type { MovementFilterValues } from "./movement-filter";

interface Options {
    values: MovementFilterValues;
    /** Tipos que a conta exibida aceita, com o rótulo dela. */
    typeOptions: readonly MovementTypeOption[];
    /** Sem período quando quem usa já o fixa (ex.: o ciclo de uma fatura). */
    withDateRange?: boolean;
    onApply: (updates: Partial<MovementFilterValues>) => void;
}

/** Filtros do extrato como etiquetas da barra do desktop: direção, tipos e, se couber, período. */
export function resolveStatementFilters({ values, typeOptions, withDateRange, onApply }: Options): ResolvedFilter[] {
    const { direction, types = [], from, to } = values;

    const filters: ResolvedFilter[] = [
        {
            name: "direction",
            label: "Direção",
            icon: ArrowUpDown,
            isActive: Boolean(direction),
            text: direction ? MOVEMENT_DIRECTION_THEMES[direction].label : "Direção",
            value: direction,
            onChange: (value) => onApply({ direction: value as MovementFilterValues["direction"] }),
            options: [
                { value: "CREDIT", label: MOVEMENT_DIRECTION_THEMES.CREDIT.label },
                { value: "DEBIT", label: MOVEMENT_DIRECTION_THEMES.DEBIT.label },
            ],
            allLabel: MOVEMENT_DIRECTION_THEMES.ALL.label,
        },
    ];

    if (typeOptions.length > 0) {
        filters.push({
            name: "types",
            label: "Tipo",
            icon: Shapes,
            isActive: types.length > 0,
            text: formatTypes(types, typeOptions),
            value: types,
            onChange: (value) => onApply({ types: value as MovementEntryType[] | undefined }),
            allLabel: "Todos",
            children: () => <TypeOptions value={types} options={typeOptions} onChange={(next) => onApply({ types: next })} />,
        });
    }

    if (withDateRange) {
        filters.push({
            name: "period",
            label: "Período",
            icon: CalendarRange,
            isActive: Boolean(from || to),
            text: formatPeriod(from, to),
            value: from,
            onChange: () => onApply({ from: undefined, to: undefined }),
            allLabel: "Todos",
            children: () => <PeriodCalendar from={from} to={to} onApply={onApply} />,
        });
    }

    return filters;
}

function formatTypes(types: MovementEntryType[], options: readonly MovementTypeOption[]) {
    if (types.length === 0) return "Tipo";
    if (types.length > 1) return `${types.length} tipos`;
    return options.find(({ value }) => value === types[0])?.label ?? "1 tipo";
}

function formatPeriod(from?: string, to?: string) {
    if (from && to) return from === to ? formatCivilDate(from) : `${formatCivilDate(from)} – ${formatCivilDate(to)}`;
    if (from) return `Desde ${formatCivilDate(from)}`;
    return to ? `Até ${formatCivilDate(to)}` : "Período";
}

interface TypeOptionsProps {
    value: MovementEntryType[];
    options: readonly MovementTypeOption[];
    onChange: (types: MovementEntryType[] | undefined) => void;
}

/** Aceita mais de um tipo, por isso o popover continua aberto a cada escolha. */
function TypeOptions({ value, options, onChange }: TypeOptionsProps) {
    return (
        <ToggleGroup
            multiple
            orientation="vertical"
            spacing={0.5}
            value={value}
            onValueChange={(next: string[]) => onChange(next.length > 0 ? (next as MovementEntryType[]) : undefined)}
            aria-label="Tipo"
            className="-m-1.5 min-w-48"
        >
            {options.map((option) => (
                <ToggleGroupItem
                    key={option.value}
                    value={option.value}
                    className="w-full justify-between gap-3 px-2 font-normal aria-pressed:bg-transparent aria-pressed:font-medium aria-pressed:hover:bg-muted"
                >
                    <span className="truncate">{option.label}</span>
                    {value.includes(option.value) && <Check aria-hidden />}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}

/** A URL pode trazer qualquer texto: o que não for data civil fica fora do calendário. */
const toPickerDate = (value?: string) =>
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? civilToLocalMidnight(value) : undefined;

function PeriodCalendar({ from, to, onApply }: { from?: string; to?: string; onApply: Options["onApply"] }) {
    const selected: DateRange | undefined = from || to ? { from: toPickerDate(from), to: toPickerDate(to) } : undefined;

    return (
        <Calendar
            mode="range"
            defaultMonth={selected?.from}
            selected={selected}
            onSelect={(range) =>
                onApply({
                    from: range?.from && toCivilString(range.from),
                    to: range?.to && toCivilString(range.to),
                })
            }
            captionLayout="dropdown"
            locale={CALENDAR_LOCALE}
            className="p-0"
        />
    );
}
