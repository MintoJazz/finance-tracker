import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useCreateInstallmentDesktop, useCreateInstallmentMobile } from "@/features/create-installment/hooks/use-create-installment";
import CreateInstallmentModalViewDesktop from "./desktop";
import CreateInstallmentModalViewMobile from "./mobile";
import type { CreateInstallmentModalInput, CreateInstallmentModalProps } from "./types";

export const CreateInstallmentModalConfig: AdaptiveConfig<CreateInstallmentModalInput, CreateInstallmentModalProps> = {
    views: {
        mobile: { hook: useCreateInstallmentMobile, View: CreateInstallmentModalViewMobile },
        desktop: { hook: useCreateInstallmentDesktop, View: CreateInstallmentModalViewDesktop },
    },
};
