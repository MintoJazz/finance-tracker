import type { CycleBalanceType, CycleFrequency, CycleRange, CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";

export interface CycleRuleRecord {
    id: number;
    agreementId: number;
    dueDay: number;
    dueMonth: number | null;
    closingDay: number | null;
    closingMonth: number | null;
    effectiveFrom: Date;
}

export interface CycleWindowBoundaries {
    range: CycleRange; // { from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }
    beginsAt: Date;
    endsAt: Date;
    closingDate: Date | null;
    dueDate: Date;
    label: string;
    rule: CycleRuleRecord;
    isBridgeCycle: boolean;
}

/** Conta com ciclo e a data de competência que cai em um deles. */
export interface CyclePeriodRef {
    balanceId: number;
    date: Date;
}

export type CyclePeriodLookup = (ref: CyclePeriodRef) => CycleRange | null;

export interface AgreementContextRecord {
    balanceId: number;
    balanceName: string;
    balanceType: CycleBalanceType;
    isActive: boolean;
    frequency: CycleFrequency;
    interval: number;
    startsAt: Date;
    endsAt: Date | null;
}

export interface FindCycleRulesInWindowParams {
    agreementId: number;
    contextId: number;
    from: Date;
    to: Date;
}

export interface AggregateCyclesParams {
    balanceId: number;
    contextId: number;
    balanceType: CycleBalanceType;
    windows: CycleWindowBoundaries[];
    today: Date;
    isOnce: boolean;
    includeProjected?: boolean;
    /**
     * Inclui ciclos vencidos sem nenhum lançamento (`UNRECORDED`). Padrão `true`: o detalhe de um ciclo
     * e o seletor de fatura precisam da janela mesmo vazia. Listas de ciclos de um compromisso passam
     * `false`: não há projeção no passado, então o passado só mostra o que foi registrado (DIR-DOM-018).
     */
    includeUnrecorded?: boolean;
    statuses?: CycleStatus[];
}

export interface AggregatedCycleRow {
    from: Date;
    to: Date;
    dueDate: Date;
    closingDate: Date | null;
    label: string;
    ruleId: number;
    movementsCount: number;
    isConsolidated: boolean;
    recognizedAmount: number;
    paidAmount: number;
    transferredAmount: number;
    remainingAmount: number;
    totalAmount: number;
    settlementDate: Date | null;
    hasReceipt: boolean;
    isOverdue: boolean;
    status: CycleStatus;
}

export interface CycleDetailOutput {
    balance: {
        id: number;
        name: string;
        balanceType: CycleBalanceType;
        frequency: CycleFrequency;
        interval: number;
    };
    cycle: {
        range: CycleRange;
        label: string;
        dueDate: string;
        closingDate: string | null;
        settlementDate: string | null;
        status: CycleStatus;
        isConsolidated: boolean;
        isOverdue: boolean;
        isBridgeCycle: boolean;
        hasReceipt: boolean;
        movementsCount: number;
        amounts: {
            total: number;
            recognized: number;
            paid: number;
            transferred: number;
            remaining: number;
        };
    };
    rule: {
        id: number;
        effectiveFrom: string;
        dueDay: number;
        dueMonth: number | null;
        closingDay: number | null;
        closingMonth: number | null;
    };
    navigation: {
        prev: CycleRange | null;
        next: CycleRange | null;
    };
}
