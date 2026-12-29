import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { CycleAgreement, CycleDirection, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { EntityOption } from "@/types/entity.types";
import type { PlannerCycleRef } from "./schemas/planner-simulation.schema";

/**
 * Ciclo no planner: o item canônico, com o acordo sempre preenchido, porque a lista mistura acordos.
 *
 * No vencido sem registro (`UNRECORDED`), `amount` é o valor esperado, só como referência, e
 * `remaining` é zero, porque não há dívida registrada (`DIR-DOM-042`).
 */
export type PlannerCycle = CycleListItem & { agreement: CycleAgreement };

export interface PlannerCycles {
    horizon: MacroHorizonInfo;
    /** Por vencimento. O grupo sai da situação (`PLANNER_GROUP_BY_STATUS`). */
    cycles: PlannerCycle[];
    /** Ciclos do período inteiro: busca e filtros não o mudam. */
    unfilteredTotal: number;
}

/** Totais do período inteiro, em centavos: busca e filtros não os mudam. */
export interface PlannerTotals {
    toPay: number;
    toReceive: number;
    paid: number;
    received: number;
    /** Ciclos ainda projetados, já somados nos totais. */
    projectedCount: number;
    /** Vencidos sem registro: valor esperado, fora dos totais. */
    unrecorded: { count: number; toPay: number; toReceive: number };
}

export interface PlannerRecurrence {
    recurrence: RecurrenceSummary;
    /**
     * Valor gravado do interruptor. Não é o `recurrence.isActive`, que é calculado e fica falso
     * também na recorrência que ainda não começou.
     */
    isEnabled: boolean;
}

export interface PlannerSimulationStep {
    cycle: PlannerCycle;
    /** O que a liquidação move: o restante ou, no vencido sem registro, o esperado. */
    amount: number;
    /** Soma das carteiras depois deste ciclo; pode ser negativa. */
    walletsAfter: number;
}

/** Saldo antes e depois dos escolhidos, em centavos: `after` é `before + change`. Dívida é negativa. */
export interface PlannerSimulationBalance {
    before: number;
    change: number;
    after: number;
}

/** Conta com saldo que os escolhidos mudam. Hoje só o cartão da fatura escolhida, cuja dívida diminui. */
export interface PlannerSimulationAccountBalance extends PlannerSimulationBalance {
    target: EntityOption;
    /** Os ciclos que formam a mudança, um por linha; os dados deles estão em `steps`. */
    cycles: PlannerCycleRef[];
}

/** Quanto os escolhidos mudam numa categoria, numa direção. */
export interface PlannerSimulationCategory {
    /** `null` quando o acordo não tem categoria. */
    target: EntityOption | null;
    direction: CycleDirection;
    amount: number;
    /** Os ciclos que formam o valor, um por linha; os dados deles estão em `steps`. */
    cycles: PlannerCycleRef[];
}

export interface PlannerSimulation {
    toPay: number;
    toReceive: number;
    /** Soma das carteiras ativas; pode ser negativa. */
    wallets: PlannerSimulationBalance;
    /** Por vencimento. Ciclo pedido que não está aqui sumiu ou não pode mais ser simulado. */
    steps: PlannerSimulationStep[];
    balances: PlannerSimulationAccountBalance[];
    categories: PlannerSimulationCategory[];
}
