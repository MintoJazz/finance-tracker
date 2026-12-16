import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import { useArchivedWallets } from "@/features/archived-wallets/hooks/use-archived-wallets";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import ArchivedWalletsViewDesktop from "./desktop";
import ArchivedWalletsViewMobile from "./mobile";
import type { ArchivedWalletsViewProps } from "./types";

export const ArchivedWalletsConfig: AdaptiveConfig<WalletSummary[], ArchivedWalletsViewProps> = {
  views: {
    mobile: { hook: useArchivedWallets, View: ArchivedWalletsViewMobile },
    desktop: { hook: useArchivedWallets, View: ArchivedWalletsViewDesktop },
  },
};
