import type { Action } from "@/types/actions.types";

export interface CardActionTarget {
    id: number;
    name: string;
    isArchived: boolean;
}

export interface CardOverviewActionContext {
    onCreate(): void;
}

export interface CardActionContext {
    onView?(card: CardActionTarget): void;
    onEdit(card: CardActionTarget): void;
    onArchive(card: CardActionTarget): void;
    onExpense?(card: CardActionTarget): void;
    onPayInvoice?(card: CardActionTarget): void;
    /** Registra um novo AgreementAmountEntry (limite). */
    onAdjustLimit?(card: CardActionTarget): void;
    /** Registra um novo CycleRule (fechamento/vencimento da fatura). */
    onAdjustDeadlines?(card: CardActionTarget): void;
}

export type CardItemActionContext<TItem extends CardActionTarget = CardActionTarget> = {
    item: TItem;
} & CardActionContext;

export type CardOverviewAction = Action<CardOverviewActionContext>;
export type CardItemAction<TItem extends CardActionTarget = CardActionTarget> = Action<
    CardItemActionContext<TItem>
>;
