import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import type { Action } from "@/types/actions.types";

export interface WalletProfileCommandContext {
  item: WalletDetails;
  editHref: (wallet: WalletDetails) => string;
  onArchive: (wallet: WalletDetails) => void;
  onRestore: (wallet: WalletDetails) => void;
  onTransfer?: (wallet: WalletDetails) => void;
}

export type WalletProfileCommand = Action<WalletProfileCommandContext>;

export interface StatementItemActionContext {
  onViewDetails?: (item: MovementListItem) => void;
  onReverse?: (item: MovementListItem) => void;
}

export type StatementItemAction = Action<StatementItemActionContext & { item: MovementListItem }>;
