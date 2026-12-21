import type { AdaptiveConfig } from "@/types/adaptive.types";
import type {
    CreateInstallmentModalInput,
    CreateInstallmentModalProps,
} from "./types";
import { useCreateInstallmentModal } from "@/features/create-installment/hooks/use-create-installment";
import CreateInstallmentModalViewDesktop from "@/features/create-installment/view/desktop";
import CreateInstallmentModalViewMobile from "@/features/create-installment/view/mobile";

export const CreateInstallmentModalConfig: AdaptiveConfig<
    CreateInstallmentModalInput,
    CreateInstallmentModalProps
> = {
    views: {
        mobile: {
            hook: useCreateInstallmentModal,
            View: CreateInstallmentModalViewMobile,
        },
        desktop: {
            hook: useCreateInstallmentModal,
            View: CreateInstallmentModalViewDesktop,
        },
    },
};

export { useCreateInstallmentModal } from "@/features/create-installment/hooks/use-create-installment";
export * from "./types";
