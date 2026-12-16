import { ArchiveRestore } from "lucide-react";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { Action } from "@/types/actions.types";

export interface ArchivedWalletListContext {
  onRestore: (wallet: WalletSummary) => void;
}

type ArchivedWalletCommandContext = ArchivedWalletListContext & { item: WalletSummary };

export const ARCHIVED_WALLET_COMMANDS: Action<ArchivedWalletCommandContext>[] = [
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
];
