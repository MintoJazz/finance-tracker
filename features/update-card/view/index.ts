import { useUpdateCardModal } from "@/features/update-card/hooks/use-update-card-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import UpdateCardModalViewDesktop from "./desktop";
import { useUpdateCardModalDesktop } from "./desktop/hook";
import UpdateCardModalViewMobile from "./mobile";
import type { UpdateCardModalInput, UpdateCardModalProps } from "./types";

export const UpdateCardModalConfig: AdaptiveConfig<UpdateCardModalInput, UpdateCardModalProps> = {
  views: {
    mobile: { hook: useUpdateCardModal, View: UpdateCardModalViewMobile },
    desktop: { hook: useUpdateCardModalDesktop, View: UpdateCardModalViewDesktop },
  },
};
