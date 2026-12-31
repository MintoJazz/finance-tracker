import { useAdjustCardLimitModal } from "@/features/adjust-card-limit/hooks/use-adjust-card-limit-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustCardLimitModalViewDesktop from "./desktop";
import { useAdjustCardLimitModalDesktop } from "./desktop/hook";
import AdjustCardLimitModalViewMobile from "./mobile";
import type { AdjustCardLimitModalInput, AdjustCardLimitModalProps } from "./types";

export const AdjustCardLimitModalConfig: AdaptiveConfig<AdjustCardLimitModalInput, AdjustCardLimitModalProps> = {
  views: {
    mobile: { hook: useAdjustCardLimitModal, View: AdjustCardLimitModalViewMobile },
    desktop: { hook: useAdjustCardLimitModalDesktop, View: AdjustCardLimitModalViewDesktop },
  },
};
