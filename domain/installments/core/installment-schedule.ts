import type { InstallmentScheduleItem } from "../models/installment-records";
export type { InstallmentScheduleItem };
import { addMonths } from "date-fns";
import {
    civilToLocalNoon,
    toCivilString,
} from "@/lib/civil-date";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import { InstallmentDomainError } from "@/domain/installments/core/installment-errors";


/**
 * Divide o total em `count` parcelas inteiras: as N-1 primeiras valem `floor(total / count)`
 * e a última absorve o resto, de modo que a soma é sempre exatamente o total.
 */
export function splitInstallmentAmounts(total: number, count: number): number[] {
    if (!Number.isInteger(total) || total <= 0) {
        throw new InstallmentDomainError(
            "O valor total deve ser um inteiro positivo, em centavos.",
            "INVALID_TOTAL"
        );
    }
    if (!Number.isInteger(count) || count < 1) {
        throw new InstallmentDomainError(
            "O número de parcelas deve ser um inteiro positivo.",
            "INVALID_COUNT"
        );
    }

    const base = Math.floor(total / count);
    const amounts = Array<number>(count).fill(base);
    amounts[count - 1] = total - base * (count - 1);
    return amounts;
}

/**
 * Cronograma mensal a partir da 1ª data. Cada data é calculada a partir da primeira
 * (não da anterior), então o dia é limitado ao fim do mês sem acumular deslocamento
 * (31/jan, 28/fev, 31/mar).
 */
export function buildInstallmentSchedule(params: {
    firstDate: string;
    /** A data da compra, quando a 1ª parcela fica em outro dia para cair na fatura escolhida. */
    purchaseDate?: string;
    total: number;
    count: number;
}): InstallmentScheduleItem[] {
    const first = civilToLocalNoon(params.firstDate);
    const purchase = params.purchaseDate && params.purchaseDate !== params.firstDate ? civilToLocalNoon(params.purchaseDate) : null;
    return splitInstallmentAmounts(params.total, params.count).map((amount, index) => ({
        number: index + 1,
        date: toCivilString(addMonths(first, index)),
        ...(purchase && { purchaseDate: toCivilString(addMonths(purchase, index)) }),
        amount,
    }));
}

const MONTH_ABBR = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
] as const;

export interface CalculateInstallmentHorizonParams {
    totalInstallments: number;
    /** Vencimento efetivo da 1ª parcela em aberto (ou 1ª atrasada); nulo se quitado ou sem parcelas. */
    nextDueDate: string | null;
    /** Vencimento efetivo da última parcela; nulo se sem parcelas. */
    endsAt: string | null;
    /** Vencimento efetivo da 1ª parcela, quando conhecido; padrão derivado de `endsAt` e `totalInstallments`. */
    firstDueDate?: string | null;
    offset: number;
    today: Date;
}

export type InstallmentCycleHorizon = MacroHorizonInfo & {
    from: string;
    to: string;
};

/**
 * Calcula em O(1) a janela de 12 meses (ano dinâmico) do parcelamento sem precisar carregar os ciclos.
 *
 * - Os blocos de 12 meses são fixados a partir do mês da 1ª parcela (1..12, 13..24, ...), de modo
 *   que parcelamentos de até 12x sempre cabem numa única página.
 * - Com parcelas em aberto: `offset = 0` abre no bloco que contém `nextDueDate` (1ª atrasada ou
 *   próxima em aberto).
 * - Quitado (`nextDueDate === null`): `offset = 0` abre no último bloco (que contém `endsAt`).
 * - Sem parcelas: janela de 12 meses a partir do mês atual, sem paginação.
 */
export function calculateInstallmentCycleHorizon(
    params: CalculateInstallmentHorizonParams
): InstallmentCycleHorizon {
    const { totalInstallments, nextDueDate, endsAt, firstDueDate, offset, today } = params;

    if (totalInstallments <= 0 || !endsAt) {
        const start = today.getFullYear() * 12 + today.getMonth();
        const end = start + 11;
        return {
            label: formatDynamicYearLabel(start, end),
            offset: 0,
            canPrev: false,
            canNext: false,
            prevOffset: 0,
            nextOffset: 0,
            from: formatMonthStart(start),
            to: formatMonthEnd(end),
            hasPagination: false,
        };
    }

    const lastMonth = monthIndexOf(endsAt);
    const derivedFirstMonth = lastMonth - (totalInstallments - 1);
    const rawFirstMonth = firstDueDate
        ? monthIndexOf(firstDueDate)
        : nextDueDate
          ? Math.min(derivedFirstMonth, monthIndexOf(nextDueDate))
          : derivedFirstMonth;
    const firstMonth = Math.min(rawFirstMonth, lastMonth);

    const lastBlock = Math.floor((lastMonth - firstMonth) / 12);
    const defaultBlock = nextDueDate
        ? Math.min(
              Math.max(Math.floor((monthIndexOf(nextDueDate) - firstMonth) / 12), 0),
              lastBlock
          )
        : lastBlock;

    const firstOffset = defaultBlock === 0 ? 0 : -defaultBlock;
    const lastOffset = lastBlock - defaultBlock;
    const current = Math.min(Math.max(offset, firstOffset), lastOffset);

    const activeBlock = defaultBlock + current;
    const windowStart = firstMonth + activeBlock * 12;
    const windowEnd = windowStart + 11;

    return {
        label: formatDynamicYearLabel(windowStart, windowEnd),
        offset: current,
        canPrev: current > firstOffset,
        canNext: current < lastOffset,
        prevOffset: Math.max(current - 1, firstOffset),
        nextOffset: Math.min(current + 1, lastOffset),
        from: formatMonthStart(windowStart),
        to: formatMonthEnd(windowEnd),
        hasPagination: firstOffset !== lastOffset,
    };
}

function monthIndexOf(civilDate: string): number {
    const year = Number(civilDate.slice(0, 4));
    const month = Number(civilDate.slice(5, 7)) - 1;
    return year * 12 + month;
}

function splitMonthIndex(index: number): { year: number; month: number } {
    const year = Math.floor(index / 12);
    const month = index - year * 12;
    return { year, month };
}

function formatMonthStart(index: number): string {
    const { year, month } = splitMonthIndex(index);
    return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-01`;
}

function formatMonthEnd(index: number): string {
    const { year, month } = splitMonthIndex(index);
    const lastDay = new Date(year, month + 1, 0).getDate();
    return `${String(year).padStart(4, "0")}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
}

function formatDynamicYearLabel(startIndex: number, endIndex: number): string {
    const start = splitMonthIndex(startIndex);
    const end = splitMonthIndex(endIndex);
    if (start.year === end.year && start.month === 0 && end.month === 11) {
        return String(start.year);
    }
    return `${MONTH_ABBR[start.month]}/${start.year} – ${MONTH_ABBR[end.month]}/${end.year}`;
}
