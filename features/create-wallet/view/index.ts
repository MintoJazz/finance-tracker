import { useCreateWalletModal } from "@/features/create-wallet/hooks/use-create-wallet-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import CreateWalletModalViewDesktop from "./desktop";
import { useCreateWalletModalDesktop } from "./desktop/hook";
import CreateWalletModalViewMobile from "./mobile";
import type { CreateWalletModalInput, CreateWalletModalProps } from "./types";

export const CreateWalletModalConfig: AdaptiveConfig<CreateWalletModalInput, CreateWalletModalProps> = {
  views: {
    mobile: { hook: useCreateWalletModal, View: CreateWalletModalViewMobile },
    desktop: { hook: useCreateWalletModalDesktop, View: CreateWalletModalViewDesktop },
  },
};
