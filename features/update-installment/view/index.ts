import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useUpdateInstallment } from "@/features/update-installment/hooks/use-update-installment";
import EditInstallmentModalViewDesktop from "./desktop";
import EditInstallmentModalViewMobile from "./mobile";
import type { EditInstallmentModalInput, EditInstallmentModalProps } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const EditInstallmentModalConfig: AdaptiveConfig<EditInstallmentModalInput, EditInstallmentModalProps> = {
    views: {
        mobile: { hook: useUpdateInstallment, View: EditInstallmentModalViewMobile },
        desktop: { hook: useUpdateInstallment, View: EditInstallmentModalViewDesktop },
    },
};
