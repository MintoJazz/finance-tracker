import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useRecordCycleBillDesktop, useRecordCycleBillMobile } from "../hooks/use-record-cycle-bill";
import CycleBillModalViewDesktop from "./desktop";
import CycleBillModalViewMobile from "./mobile";
import type { CycleBillModalInput, CycleBillModalProps } from "./types";

export const CycleBillModalConfig: AdaptiveConfig<CycleBillModalInput, CycleBillModalProps> = {
    views: {
        mobile: { hook: useRecordCycleBillMobile, View: CycleBillModalViewMobile },
        desktop: { hook: useRecordCycleBillDesktop, View: CycleBillModalViewDesktop },
    },
};
