import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import type { Action } from "@/types/actions.types";

export interface WalletProfileCommandContext {
  item: WalletDetails;
  editHref: (wallet: WalletDetails) => string;
  onArchive: (wallet: WalletDetails) => void;
  onRestore: (wallet: WalletDetails) => void;
  onTransfer?: (wallet: WalletDetails) => void;
}

export type WalletProfileCommand = Action<WalletProfileCommandContext>;
