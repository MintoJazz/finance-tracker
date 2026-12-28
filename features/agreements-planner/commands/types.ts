import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { Action } from "@/types/actions.types";

export interface PlannerCycleCommandContext {
    /** Valor do interruptor; `null` quando a recorrência não está na lista. */
    isRecurrenceEnabled: (id: number) => boolean | null;
    onSetRecurrenceEnabled: (recurrence: { id: number; name: string }, isEnabled: boolean) => void;
}

export type PlannerCycleCommand = Action<{ item: CycleListItem } & PlannerCycleCommandContext>;

export interface PlannerCommandContext {
    isSimulating: boolean;
    onSimulate: () => void;
    onOpenRecurrences: () => void;
}

export type PlannerCommand = Action<PlannerCommandContext>;
