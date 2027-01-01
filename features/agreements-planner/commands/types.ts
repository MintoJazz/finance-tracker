import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { PlannerCycle } from "@/features/agreements-planner/types";
import type { Action } from "@/types/actions.types";

export interface PlannerCycleCommandContext {
    /** O ciclo do planner por trás do item da lista; `undefined` quando ele já saiu dela. */
    findCycle: (item: CycleListItem) => PlannerCycle | undefined;
    onUndoPayment: (cycle: PlannerCycle) => void;
    onWaiveCycle: (cycle: PlannerCycle) => void;
    onUndoWaiver: (cycle: PlannerCycle) => void;
    onCancelOneTime: (cycle: PlannerCycle) => void;
    /** Valor do interruptor; `null` quando a recorrência não está na lista. */
    isRecurrenceEnabled: (id: number) => boolean | null;
    onSetRecurrenceEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

export type PlannerCycleCommand = Action<{ item: CycleListItem } & PlannerCycleCommandContext>;

export interface PlannerCommandContext {
    onOpenRecurrences: () => void;
}

export type PlannerCommand = Action<PlannerCommandContext>;

export interface PlannerDesktopCommandContext extends PlannerCommandContext {
    /** Ciclos marcados para simular. */
    simulatedCount: number;
    /** Drawer na frente dos outros. */
    frontDrawer: "simulation" | "recurrences" | null;
    onShowSimulation: () => void;
}

export type PlannerDesktopCommand = Action<PlannerDesktopCommandContext>;
