import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useUpdateInstallment } from "@/features/update-installment/hooks/use-update-installment";
import EditInstallmentModalViewDesktop from "./desktop";
import { useUpdateInstallmentDesktop } from "./desktop/hook";
import EditInstallmentModalViewMobile from "./mobile";
import type { EditInstallmentModalInput, EditInstallmentModalProps } from "./types";

export const EditInstallmentModalConfig: AdaptiveConfig<EditInstallmentModalInput, EditInstallmentModalProps> = {
    views: {
        mobile: { hook: useUpdateInstallment, View: EditInstallmentModalViewMobile },
        desktop: { hook: useUpdateInstallmentDesktop, View: EditInstallmentModalViewDesktop },
    },
};
