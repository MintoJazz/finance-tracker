/** Parte pura do detalhe de um ciclo: qual período abrir, a vizinhança e a montagem. */
import { addDays, format, parseISO, startOfDay, subDays } from "date-fns";
import { civilToLocalMidnight, utcDateToCivil } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import { toCivilDate } from "@/lib/formatters";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import { CycleDetailValidator } from "./cycle-detail.validator";
import { resolveCycleStart } from "./cycle-start";
import { CycleWindowEngine } from "./cycle-window.engine";
import type {
    AggregatedCycleRow,
    AgreementContextRecord,
    CycleDetailOutput,
    CycleRuleRecord,
    CycleWindowBoundaries,
} from "./cycle.types";

const dbDateToLocal = (date: Date) => civilToLocalMidnight(utcDateToCivil(date));

export function toCycleSchedule({ balanceType, frequency, interval, startsAt, endsAt }: AgreementContextRecord) {
    return {
        frequency,
        interval,
        startsAt: resolveCycleStart(balanceType, dbDateToLocal(startsAt)),
        endsAt: endsAt ? dbDateToLocal(endsAt) : null,
    };
}

export type CycleSchedule = ReturnType<typeof toCycleSchedule>;

/** Sem período pedido: a data de referência (hoje, presa à vigência) e onde buscar as regras dela. */
export function cycleReference(today: Date, schedule: CycleSchedule) {
    const date = CycleWindowEngine.clampToAgreement(startOfDay(today), schedule);
    return { date, window: { from: subDays(date, 60), to: addDays(date, 60) } };
}

export function cycleRangeAt(date: Date, schedule: CycleSchedule, rules: CycleRuleRecord[]): CycleRange | null {
    return CycleWindowEngine.resolveWindowForDate(date, schedule, rules)?.range ?? null;
}

/** Ciclos são contíguos: um dia antes e um depois alcançam o anterior e o próximo. */
export function cycleNeighborhood(range: CycleRange) {
    return {
        from: subDays(startOfDay(parseISO(range.from)), 1),
        to: addDays(startOfDay(parseISO(range.to)), 1),
    };
}

export function resolveNeighborhood(range: CycleRange, schedule: CycleSchedule, rules: CycleRuleRecord[]) {
    const generatedWindows = CycleWindowEngine.generateWindows({
        agreement: schedule,
        rules,
        window: cycleNeighborhood(range),
        anchorMode: "OVERLAP",
    });
    const validation = CycleDetailValidator.validateAndExtractNeighborhood({
        requestedRange: range,
        agreement: schedule,
        generatedWindows,
    });
    if (!validation.ok) throw new DomainError(validation.error.message);
    return validation.value;
}

// Colunas `date` do $queryRaw chegam como meia-noite UTC; format() no fuso local deslocaria -1 dia.
const civil = (date: Date) => format(toCivilDate(date), "yyyy-MM-dd");

export function toCycleDetailOutput(
    agreement: AgreementContextRecord,
    { prev, current, next }: { prev: CycleWindowBoundaries | null; current: CycleWindowBoundaries; next: CycleWindowBoundaries | null },
    aggregated: AggregatedCycleRow,
): CycleDetailOutput {
    return {
        balance: {
            id: agreement.balanceId,
            name: agreement.balanceName,
            balanceType: agreement.balanceType,
            frequency: agreement.frequency,
            interval: agreement.interval,
        },
        cycle: {
            range: current.range,
            label: aggregated.label,
            dueDate: civil(aggregated.dueDate),
            closingDate: aggregated.closingDate ? civil(aggregated.closingDate) : null,
            settlementDate: aggregated.settlementDate ? civil(aggregated.settlementDate) : null,
            status: aggregated.status,
            isConsolidated: aggregated.isConsolidated,
            isOverdue: aggregated.isOverdue,
            isBridgeCycle: current.isBridgeCycle,
            hasReceipt: aggregated.hasReceipt,
            movementsCount: aggregated.movementsCount,
            amounts: {
                total: aggregated.totalAmount,
                recognized: aggregated.recognizedAmount,
                paid: aggregated.paidAmount,
                transferred: aggregated.transferredAmount,
                remaining: aggregated.remainingAmount,
            },
        },
        rule: {
            id: current.rule.id,
            effectiveFrom: format(current.rule.effectiveFrom, "yyyy-MM-dd"),
            dueDay: current.rule.dueDay,
            dueMonth: current.rule.dueMonth,
            closingDay: current.rule.closingDay,
            closingMonth: current.rule.closingMonth,
        },
        navigation: { prev: prev?.range ?? null, next: next?.range ?? null },
    };
}
