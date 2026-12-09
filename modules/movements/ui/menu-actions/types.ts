import type { Action } from "@/types/actions.types";
import type { MovementEntry } from "@/modules/movements/models/movement-entry.schema";
import type { WalletMovement } from "@/modules/movements/models/wallet-movement.schema";

export interface MovementActionContext {
    onViewDetails?: (movement: WalletMovement) => void;
    onViewReceipt?: (movement: WalletMovement) => void;
}

export type MovementItemActionContext = {
    item: WalletMovement;
} & MovementActionContext;

export type MovementItemAction = Action<MovementItemActionContext>;

export interface MovementEntryActionContext {
    onViewDetails?: (entry: MovementEntry) => void;
    onViewReceipt?: (entry: MovementEntry) => void;
    onReverse?: (entry: MovementEntry) => void;
}

export type MovementEntryItemActionContext = {
    item: MovementEntry;
} & MovementEntryActionContext;

export type MovementEntryItemAction = Action<MovementEntryItemActionContext>;
