import type {
  WalletListDesktopSlice,
  WalletListMobileSlice,
} from "@/features/wallets-overview/blocks/wallet-list/types";
import type { WalletsOverviewBase } from "@/features/wallets-overview/hooks/use-wallets-overview";

type OverviewSlices = Omit<WalletsOverviewBase, "list">;

export interface WalletsOverviewDesktopProps extends OverviewSlices {
  list: WalletListDesktopSlice;
}

export interface WalletsOverviewMobileProps extends OverviewSlices {
  list: WalletListMobileSlice;
}
