import { addMonths, endOfMonth, format, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { toCivilString } from "@/lib/civil-date";
import { formatCivilDate } from "@/lib/formatters";

interface Params {
    /** Meses a partir do atual; ignorado quando há `from` e `to`. */
    filters: { offset?: number; from?: string; to?: string };
    today: Date;
}

/** Um mês inteiro ou o período escolhido, para telas que juntam contratos de frequências diferentes. */
export function resolveMonthHorizon({ filters: { offset = 0, from, to }, today }: Params): CycleRange & { horizon: MacroHorizonInfo } {
    const navigation = { canPrev: true, canNext: true, hasPagination: true };

    if (from && to) {
        return {
            from,
            to,
            horizon: {
                ...navigation,
                label: `${formatCivilDate(from)} – ${formatCivilDate(to)}`,
                offset: 0,
                prevOffset: -1,
                nextOffset: 1,
                from,
                to,
                isCustom: true,
            },
        };
    }

    const month = addMonths(startOfMonth(today), offset);
    const label = format(month, "MMMM yyyy", { locale: ptBR });
    return {
        from: toCivilString(month),
        to: toCivilString(endOfMonth(month)),
        horizon: {
            ...navigation,
            label: label.charAt(0).toUpperCase() + label.slice(1),
            offset,
            prevOffset: offset - 1,
            nextOffset: offset + 1,
        },
    };
}
