import type { AdaptiveConfig } from "@/types/adaptive.types";
import ChangeInstallmentCategoryModalViewDesktop from "@/features/change-installment-category/view/desktop";
import { useChangeInstallmentCategoryModal } from "@/features/change-installment-category/hooks/use-change-installment-category";
import ChangeInstallmentCategoryModalViewMobile from "@/features/change-installment-category/view/mobile";
import type {
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps,
} from "./types";

export const ChangeInstallmentCategoryModalConfig: AdaptiveConfig<
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps
> = {
    views: {
        mobile: {
            hook: useChangeInstallmentCategoryModal,
            View: ChangeInstallmentCategoryModalViewMobile,
        },
        desktop: {
            hook: useChangeInstallmentCategoryModal,
            View: ChangeInstallmentCategoryModalViewDesktop,
        },
    },
};

export { useChangeInstallmentCategoryModal } from "@/features/change-installment-category/hooks/use-change-installment-category";
export * from "./types";
