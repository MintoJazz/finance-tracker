import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useRecordOperationDesktop, useRecordOperationMobile, type RecordOperationInput, type RecordOperationProps } from "../hooks/use-record-operation";
import RecordOperationViewDesktop from "./desktop";
import RecordOperationViewMobile from "./mobile";

export type { RecordOperationInput };

export const RecordOperationConfig: AdaptiveConfig<RecordOperationInput, RecordOperationProps> = {
    views: {
        mobile: { hook: useRecordOperationMobile, View: RecordOperationViewMobile },
        desktop: { hook: useRecordOperationDesktop, View: RecordOperationViewDesktop },
    },
};
