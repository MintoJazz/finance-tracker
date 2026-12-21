import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useChangeInstallmentCategory } from "@/features/change-installment-category/hooks/use-change-installment-category";
import ChangeInstallmentCategoryModalViewDesktop from "./desktop";
import ChangeInstallmentCategoryModalViewMobile from "./mobile";
import type { ChangeInstallmentCategoryModalInput, ChangeInstallmentCategoryModalProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const ChangeInstallmentCategoryModalConfig: AdaptiveConfig<
    ChangeInstallmentCategoryModalInput,
    ChangeInstallmentCategoryModalProps
> = {
    views: {
        mobile: { hook: useChangeInstallmentCategory, View: ChangeInstallmentCategoryModalViewMobile },
        desktop: { hook: useChangeInstallmentCategory, View: ChangeInstallmentCategoryModalViewDesktop },
    },
};
