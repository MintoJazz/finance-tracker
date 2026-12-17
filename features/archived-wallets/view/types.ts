import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { ArchivedWalletListContext } from "@/features/archived-wallets/commands/list";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ArchivedWalletsViewProps {
  list: {
    items: WalletSummary[];
    context: ArchivedWalletListContext;
  };
  restoreContext: ConfirmDialogContext;
}
