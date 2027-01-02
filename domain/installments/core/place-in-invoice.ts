import { addMonths } from "date-fns";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";

/** Todo mês tem este dia, então a mesma data, mês a mês, cai uma vez em cada fatura. */
const LAST_COMMON_DAY = 28;

/**
 * O dia da 1ª parcela dentro da fatura dela: o da compra, quando cabe; senão, o mesmo dia do mês no período da fatura.
 * Depois do dia 28 recua para ele: 31/01 e 28/02 podem cair na mesma fatura, e a parcela seguinte ficaria nela também.
 */
export function placeInInvoice(purchaseDate: string, { from, to }: CycleRange): string {
    const day = Number(purchaseDate.slice(8, 10));
    if (day <= LAST_COMMON_DAY && purchaseDate >= from && purchaseDate <= to) return purchaseDate;

    const sameMonth = `${from.slice(0, 8)}${String(Math.min(day, LAST_COMMON_DAY)).padStart(2, "0")}`;
    const placed = sameMonth >= from ? sameMonth : toCivilString(addMonths(civilToLocalNoon(sameMonth), 1));
    return placed <= to ? placed : from;
}
