import { ArchiveRestore } from "lucide-react";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { Action } from "@/types/actions.types";

export interface ArchivedWalletCommandContext {
  item: WalletSummary;
  onRestore: (wallet: WalletSummary) => void;
}

export const ARCHIVED_WALLET_COMMANDS: Action<ArchivedWalletCommandContext>[] = [
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
];
