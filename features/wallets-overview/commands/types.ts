import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { Action } from "@/types/actions.types";

export interface WalletsOverviewCommandContext {
  createHref: string;
  archivedHref: string;
}

export interface WalletListCommandContext {
  onView: (wallet: WalletSummary) => void;
  editHref: (wallet: WalletSummary) => string;
  onArchive: (wallet: WalletSummary) => void;
}

export type WalletListItemCommandContext = WalletListCommandContext & { item: WalletSummary };

export type WalletsOverviewCommand = Action<WalletsOverviewCommandContext>;
export type WalletListCommand = Action<WalletListItemCommandContext>;
