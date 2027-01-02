import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type { CycleAgreement, CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { EntityOption } from "@/types/entity.types";

/**
 * Ciclo no planner: o item canônico, com o acordo sempre preenchido, porque a lista mistura acordos.
 *
 * No vencido sem registro (`UNRECORDED`), `amount` é o valor esperado, só como referência, e
 * `remaining` é zero, porque não há dívida registrada (`DIR-DOM-042`). Sem valor definido, `amount` é `null`.
 */
export type PlannerCycle = CycleListItem & {
    agreement: CycleAgreement;
    /** Acordo arquivado: o ciclo é só histórico, sem ação. */
    isArchived: boolean;
    /** `null` quando a baixa fica no próprio espaço: na carteira ou no cartão. */
    counterparty: PlannerCounterparty | null;
    category: EntityOption | null;
    /** Cartão que paga o acordo; `null` quando a baixa é pela carteira ou é com outra pessoa. */
    card: EntityOption | null;
    /** Já há lançamento no ciclo; sem ele, o valor é só o previsto. */
    hasEntries: boolean;
};

/** O outro lado, em outro espaço: quem recebe, no ciclo a pagar, ou quem paga, no ciclo a receber. Nunca o saldo dele. */
export interface PlannerCounterparty {
    /** Identificado pelo espaço (`id`). O nome é o do dono dele ou, sem dono, o do próprio espaço. */
    party: EntityOption;
    /** O recebimento do credor é gravado junto com o pagamento (`AUTO`) ou espera a confirmação dele (`MANUAL`). */
    mode: "AUTO" | "MANUAL";
}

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
    /** Quantos ciclos ainda não têm valor definido, por direção: ficam fora dos totais (`DEC-042`). */
    undefinedAmount: { toPay: number; toReceive: number };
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

/** De onde a simulação parte: as contas como estão agora, em centavos. */
export interface PlannerBaseline {
    /** Soma das carteiras ativas; pode ser negativa. */
    wallets: number;
    /** Os cartões e as contas ligadas a outro espaço. */
    accounts: {
        id: number;
        /** Dívida é negativa. */
        balance: number;
        /** `null` fora do cartão. */
        limit: number | null;
    }[];
    openWithPeople: PlannerSimulationPersonOpen[];
}

export interface PlannerBaselineAnswer {
    baseline: PlannerBaseline;
    /** Os ciclos pedidos como estão agora. O que não está aqui deixou de existir. */
    cycles: PlannerCycle[];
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

/** Limite do cartão, em centavos, com a conta da tela de cartões. */
export interface PlannerSimulationLimit {
    before: PlannerCardLimit;
    /** Positivo quando libera limite. Não é a diferença dos disponíveis quando o cartão passa do limite. */
    change: number;
    after: PlannerCardLimit;
}

export interface PlannerCardLimit {
    /** Nunca negativo. */
    available: number;
    /** Quanto a dívida passa do limite. */
    exceeded: number;
}

/**
 * Conta com saldo que os escolhidos mudam: o cartão, que a fatura paga e o acordo pago nele aumenta, ou a
 * conta a pagar ou a receber ligada a outro espaço. A conta baixada pela carteira não tem linha.
 */
export interface PlannerSimulationAccountBalance extends PlannerSimulationBalance {
    type: "CREDIT" | "PAYABLE" | "RECEIVABLE";
    /** `null` no cartão. */
    party: EntityOption | null;
    target: EntityOption;
    /** `null` fora do cartão, no cartão arquivado e no que não tem limite cadastrado. */
    limit: PlannerSimulationLimit | null;
    /** Os ciclos que formam a mudança, um por linha; os dados deles estão em `steps`. */
    cycles: CycleRef[];
}

/** Tudo o que está em aberto hoje com a pessoa num sentido, com ou sem ciclo escolhido. */
export interface PlannerSimulationPersonOpen {
    /** O `id` de `party`. */
    partyId: number;
    type: "PAYABLE" | "RECEIVABLE";
    /** Nunca negativo: o sentido está em `type`. */
    open: number;
}

/** Quanto os escolhidos mudam numa categoria, por efeito e momento. As linhas da mesma categoria vêm juntas. */
export interface PlannerSimulationCategory {
    /** `null` quando o acordo não tem categoria. */
    target: EntityOption | null;
    /** `RELIEF` é o reembolso que alivia o gasto na categoria de origem; não é receita. */
    effect: "EXPENSE" | "INCOME" | "RELIEF";
    /** `ON_RECEIPT`: o gasto só entra na categoria quando o credor confirmar o recebimento. */
    timing: "NOW" | "ON_RECEIPT";
    amount: number;
    /** Os ciclos que formam o valor, um por linha; os dados deles estão em `steps`. */
    cycles: CycleRef[];
}

export interface PlannerSimulation {
    toPay: number;
    toReceive: number;
    /** Soma das carteiras ativas; pode ser negativa. */
    wallets: PlannerSimulationBalance;
    /** Por vencimento. Ciclo escolhido que não está aqui sumiu ou não pode mais ser simulado. */
    steps: PlannerSimulationStep[];
    balances: PlannerSimulationAccountBalance[];
    /** Só das pessoas que aparecem em `balances`. */
    openWithPeople: PlannerSimulationPersonOpen[];
    categories: PlannerSimulationCategory[];
}
