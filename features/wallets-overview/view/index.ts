import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { Page } from "@/types/pagination.types";
import WalletsOverviewViewDesktop from "./desktop";
import { useWalletsOverviewDesktop } from "./desktop/hook";
import WalletsOverviewViewMobile from "./mobile";
import { useWalletsOverviewMobile } from "./mobile/hook";

export const WalletsOverviewConfig: AdaptiveConfig<Page<WalletSummary>> = {
  views: {
    mobile: { hook: useWalletsOverviewMobile, View: WalletsOverviewViewMobile },
    desktop: { hook: useWalletsOverviewDesktop, View: WalletsOverviewViewDesktop },
  },
};
