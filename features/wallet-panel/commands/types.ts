import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import type { Action } from "@/types/actions.types";

export interface WalletPanelCommandContext {
  item: WalletDetails;
  pageHref: string;
  editHref: string;
  onArchive: (wallet: WalletDetails) => void;
  onRestore: (wallet: WalletDetails) => void;
}

export type WalletPanelCommand = Action<WalletPanelCommandContext>;
