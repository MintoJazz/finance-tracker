import { civilToLocalNoon, toCivilString } from "@/lib/civil-date";
import { sumEffectiveAmount, type LedgerEntry } from "./agreement-ledger";

/** Valor que deve passar a valer a partir de um dia civil. */
export interface AmountTailPoint {
    date: string;
    amount: number;
}

export interface AgreementAmountAdjustmentDelta {
    amount: number;
    effectiveAt: Date;
    reason: string;
}

/**
 * Calcula os deltas append-only em `AgreementAmountEntry` necessários para que
 * o valor vigente em cada data da cauda em aberto coincida com o novo valor,
 * compensando inclusive eventuais restos antigos em datas >= 1ª data em aberto.
 */
export function buildAgreementAmountAdjustmentDeltas(
    existingEntries: LedgerEntry[],
    openTailAmounts: AmountTailPoint[],
    reason: string
): AgreementAmountAdjustmentDelta[] {
    if (openTailAmounts.length === 0) return [];

    const sortedTail = [...openTailAmounts].sort((a, b) =>
        a.date.localeCompare(b.date)
    );
    const firstOpenDate = sortedTail[0].date;

    const candidateDates = new Set<string>();
    for (const point of sortedTail) {
        candidateDates.add(point.date);
    }
    for (const entry of existingEntries) {
        const civil = typeof entry.effectiveAt === "string" ? entry.effectiveAt : toCivilString(entry.effectiveAt);
        if (civil >= firstOpenDate) {
            candidateDates.add(civil);
        }
    }

    const timeline = [...candidateDates].sort((a, b) => a.localeCompare(b));
    const runningEntries: LedgerEntry[] = [...existingEntries];
    const deltas: AgreementAmountAdjustmentDelta[] = [];

    for (const date of timeline) {
        let desired = sortedTail[0].amount;
        for (const point of sortedTail) {
            if (point.date <= date) {
                desired = point.amount;
            } else {
                break;
            }
        }

        const effectiveAt = civilToLocalNoon(date);
        const current = sumEffectiveAmount(runningEntries, effectiveAt);
        const delta = desired - current;

        if (delta !== 0) {
            deltas.push({
                amount: delta,
                effectiveAt,
                reason,
            });
            runningEntries.push({ amount: delta, effectiveAt });
        }
    }

    return deltas;
}
