import type { Action } from "@/types/actions.types";

export interface WalletActionTarget {
    id: number;
    name: string;
    isArchived: boolean;
}

export interface WalletOverviewActionContext {
    onCreate(): void;
}

export interface WalletActionContext {
    onView?(wallet: WalletActionTarget): void;
    onEdit(wallet: WalletActionTarget): void;
    onArchive(wallet: WalletActionTarget): void;
    onIncome?(wallet: WalletActionTarget): void;
    onExpense?(wallet: WalletActionTarget): void;
    onTransfer?(wallet: WalletActionTarget): void;
}

export type WalletItemActionContext<TItem extends WalletActionTarget = WalletActionTarget> = {
    item: TItem;
} & WalletActionContext;

export type WalletOverviewAction = Action<WalletOverviewActionContext>;
export type WalletItemAction<TItem extends WalletActionTarget = WalletActionTarget> = Action<
    WalletItemActionContext<TItem>
>;
