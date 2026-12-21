import { endOfDay, getQuarter, getYear, startOfDay } from "date-fns";
import { CycleHorizonCalculator } from "@/domain/cycles/core/cycle-horizon.calculator";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { civilToLocalMidnight } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";

const QUARTER_MONTHS = ["jan–mar", "abr–jun", "jul–set", "out–dez"] as const;

export interface ResolveCycleHorizonParams {
    recurrence: Pick<RecurrenceDetails, "frequency" | "startsAt" | "endsAt">;
    filters: { offset?: number; from?: string; to?: string };
    today: Date;
}

export interface CycleHorizon {
    from: Date;
    to: Date;
    horizon: MacroHorizonInfo;
}

const toCivil = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Intervalo mostrado no perfil: a vigência (contrato a termo), o período escolhido ou o ano/trimestre. */
export function resolveCycleHorizon({ recurrence, filters, today }: ResolveCycleHorizonParams): CycleHorizon {
    if (recurrence.endsAt) {
        const startsAt = recurrence.startsAt ?? toCivil(today);
        return {
            from: civilToLocalMidnight(startsAt),
            to: endOfDay(civilToLocalMidnight(recurrence.endsAt)),
            horizon: {
                label: `${formatCivilDate(startsAt)} a ${formatCivilDate(recurrence.endsAt)}`,
                offset: 0,
                canPrev: false,
                canNext: false,
                prevOffset: 0,
                nextOffset: 0,
                hasPagination: false,
            },
        };
    }

    if (filters.from && filters.to) {
        return {
            from: civilToLocalMidnight(filters.from),
            to: endOfDay(civilToLocalMidnight(filters.to)),
            horizon: {
                label: `${formatCivilDate(filters.from)} – ${formatCivilDate(filters.to)}`,
                offset: 0,
                canPrev: true,
                canNext: true,
                prevOffset: -1,
                nextOffset: 1,
                from: filters.from,
                to: filters.to,
                isCustom: true,
                hasPagination: true,
            },
        };
    }

    const offset = filters.offset ?? 0;
    const isWeekly = recurrence.frequency === "WEEKLY";
    const calculated = CycleHorizonCalculator.calculate({
        frequency: recurrence.frequency,
        today,
        offset,
        mode: isWeekly ? "CALENDAR_QUARTER" : "CALENDAR_YEAR",
    });
    const from = startOfDay(calculated.from);
    const to = endOfDay(calculated.to);
    const quarter = getQuarter(from);
    const label = isWeekly
        ? `${quarter}º Tri ${getYear(from)} (${QUARTER_MONTHS[quarter - 1]})`
        : recurrence.frequency === "YEARLY"
          ? `${getYear(from)} – ${getYear(to)}`
          : `${getYear(from)}`;

    return {
        from,
        to,
        horizon: {
            label,
            offset,
            canPrev: true,
            canNext: true,
            prevOffset: offset - 1,
            nextOffset: offset + 1,
            hasPagination: true,
        },
    };
}
