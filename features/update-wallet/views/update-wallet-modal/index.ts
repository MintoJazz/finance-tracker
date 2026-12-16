import { useUpdateWalletModal } from "@/features/update-wallet/hooks/use-update-wallet-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import UpdateWalletModalViewDesktop from "./desktop";
import UpdateWalletModalViewMobile from "./mobile";
import type { UpdateWalletModalInput, UpdateWalletModalProps } from "./types";

export const UpdateWalletModalConfig: AdaptiveConfig<UpdateWalletModalInput, UpdateWalletModalProps> = {
  views: {
    mobile: { hook: useUpdateWalletModal, View: UpdateWalletModalViewMobile },
    desktop: { hook: useUpdateWalletModal, View: UpdateWalletModalViewDesktop },
  },
};
