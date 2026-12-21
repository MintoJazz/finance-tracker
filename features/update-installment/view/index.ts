import type { AdaptiveConfig } from "@/types/adaptive.types";
import EditInstallmentModalViewDesktop from "@/features/update-installment/view/desktop";
import { useEditInstallmentModal } from "@/features/update-installment/hooks/use-update-installment";
import EditInstallmentModalViewMobile from "@/features/update-installment/view/mobile";
import type {
    EditInstallmentModalInput,
    EditInstallmentModalProps,
} from "./types";

export const EditInstallmentModalConfig: AdaptiveConfig<
    EditInstallmentModalInput,
    EditInstallmentModalProps
> = {
    views: {
        mobile: {
            hook: useEditInstallmentModal,
            View: EditInstallmentModalViewMobile,
        },
        desktop: {
            hook: useEditInstallmentModal,
            View: EditInstallmentModalViewDesktop,
        },
    },
};

export { useEditInstallmentModal } from "@/features/update-installment/hooks/use-update-installment";
export * from "./types";
