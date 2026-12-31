import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useChangeInstallmentCategory } from "@/features/change-installment-category/hooks/use-change-installment-category";
import ChangeInstallmentCategoryModalViewDesktop from "./desktop";
import { useChangeInstallmentCategoryDesktop } from "./desktop/hook";
import ChangeInstallmentCategoryModalViewMobile from "./mobile";
import type { ChangeInstallmentCategoryModalInput, ChangeInstallmentCategoryModalProps } from "./types";

export const ChangeInstallmentCategoryModalConfig: AdaptiveConfig<
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps
> = {
    views: {
        mobile: { hook: useChangeInstallmentCategory, View: ChangeInstallmentCategoryModalViewMobile },
        desktop: { hook: useChangeInstallmentCategoryDesktop, View: ChangeInstallmentCategoryModalViewDesktop },
    },
};
