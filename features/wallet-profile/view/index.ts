import type { AdaptiveConfig } from "@/types/adaptive.types";
import WalletProfileViewDesktop from "./desktop";
import { useWalletProfileDesktop } from "./desktop/hook";
import WalletProfileViewMobile from "./mobile";
import { useWalletProfileMobile } from "./mobile/hook";
import type { WalletProfileInput } from "./types";

export const WalletProfileConfig: AdaptiveConfig<WalletProfileInput> = {
  views: {
    mobile: { hook: useWalletProfileMobile, View: WalletProfileViewMobile },
    desktop: { hook: useWalletProfileDesktop, View: WalletProfileViewDesktop },
  },
};
