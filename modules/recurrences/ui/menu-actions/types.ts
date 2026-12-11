import type { Action } from "@/types/actions.types";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";

export interface RecurrenceActionTarget {
    balanceId: number;
    name: string;
    isArchived: boolean;
    isActive: boolean;
}

export interface RecurrenceOverviewActionContext {
    onCreate(): void;
}

export interface RecurrenceActionContext {
    onView?(recurrence: RecurrenceActionTarget): void;
    onEdit?(recurrence: RecurrenceActionTarget): void;
    /** Registra um novo AgreementAmountEntry (valor esperado). */
    onAdjustAmount?(recurrence: RecurrenceActionTarget): void;
    /** Registra um novo CycleRule (vencimento/fechamento). */
    onAdjustDeadlines?(recurrence: RecurrenceActionTarget): void;
    /** Ativa uma recorrência desativada (Agreement.isActive = true). */
    onActivate?(recurrence: RecurrenceActionTarget): void;
    /** Desativa uma recorrência (Agreement.isActive = false). */
    onDeactivate?(recurrence: RecurrenceActionTarget): void;
    /** Abre a confirmação de arquivamento. */
    onArchive?(recurrence: RecurrenceActionTarget): void;
    /** Abre a confirmação de desarquivamento. */
    onRestore?(recurrence: RecurrenceActionTarget): void;
}

export type RecurrenceItemActionContext<
    TItem extends RecurrenceActionTarget = RecurrenceActionTarget,
> = {
    item: TItem;
} & RecurrenceActionContext;

export interface RecurrenceCycleActionContext {
    onViewCycle?(cycle: CycleListItem): void;
    onSettleCycle?(cycle: CycleListItem): void;
}

export type RecurrenceCycleItemActionContext = {
    item: CycleListItem;
} & RecurrenceCycleActionContext;

export type RecurrenceOverviewAction = Action<RecurrenceOverviewActionContext>;
export type RecurrenceItemAction<
    TItem extends RecurrenceActionTarget = RecurrenceActionTarget,
> = Action<RecurrenceItemActionContext<TItem>>;
export type RecurrenceCycleAction = Action<RecurrenceCycleItemActionContext>;
