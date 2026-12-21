import { useEditRecurrenceDesktop, useEditRecurrenceMobile } from "@/features/update-recurrence/hooks/use-update-recurrence";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import EditRecurrenceModalViewDesktop from "./desktop";
import EditRecurrenceModalViewMobile from "./mobile";
import type { EditRecurrenceModalInput, EditRecurrenceModalProps } from "./types";

export const EditRecurrenceModalConfig: AdaptiveConfig<EditRecurrenceModalInput, EditRecurrenceModalProps> = {
    views: {
        mobile: { hook: useEditRecurrenceMobile, View: EditRecurrenceModalViewMobile },
        desktop: { hook: useEditRecurrenceDesktop, View: EditRecurrenceModalViewDesktop },
    },
};
