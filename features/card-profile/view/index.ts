import type { AdaptiveConfig } from "@/types/adaptive.types";
import CardProfileViewDesktop from "./desktop";
import { useCardProfileDesktop } from "./desktop/hook";
import CardProfileViewMobile from "./mobile";
import { useCardProfileMobile } from "./mobile/hook";
import type { CardProfileInput } from "./types";

export const CardProfileConfig: AdaptiveConfig<CardProfileInput> = {
  views: {
    mobile: { hook: useCardProfileMobile, View: CardProfileViewMobile },
    desktop: { hook: useCardProfileDesktop, View: CardProfileViewDesktop },
  },
};
