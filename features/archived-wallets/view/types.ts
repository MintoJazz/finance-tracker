import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { ConfirmDialogContext } from "@/hooks/use-confirm-action";

export interface ArchivedWalletsViewProps {
  items: WalletSummary[];
  onRestore: (wallet: WalletSummary) => void;
  restoreContext: ConfirmDialogContext;
}
