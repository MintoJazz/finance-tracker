import { useAdjustCardDeadlinesModal } from "@/features/adjust-card-deadlines/hooks/use-adjust-card-deadlines-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AdjustCardDeadlinesModalViewDesktop from "./desktop";
import AdjustCardDeadlinesModalViewMobile from "./mobile";
import type { AdjustCardDeadlinesModalInput, AdjustCardDeadlinesModalProps } from "./types";

export const AdjustCardDeadlinesModalConfig: AdaptiveConfig<AdjustCardDeadlinesModalInput, AdjustCardDeadlinesModalProps> = {
  views: {
    mobile: { hook: useAdjustCardDeadlinesModal, View: AdjustCardDeadlinesModalViewMobile },
    desktop: { hook: useAdjustCardDeadlinesModal, View: AdjustCardDeadlinesModalViewDesktop },
  },
};
