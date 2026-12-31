import { useCreateCardModal } from "@/features/create-card/hooks/use-create-card-modal";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import CreateCardModalViewDesktop from "./desktop";
import { useCreateCardModalDesktop } from "./desktop/hook";
import CreateCardModalViewMobile from "./mobile";
import type { CreateCardModalInput, CreateCardModalProps } from "./types";

export const CreateCardModalConfig: AdaptiveConfig<CreateCardModalInput, CreateCardModalProps> = {
  views: {
    mobile: { hook: useCreateCardModal, View: CreateCardModalViewMobile },
    desktop: { hook: useCreateCardModalDesktop, View: CreateCardModalViewDesktop },
  },
};
