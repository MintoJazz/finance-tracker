import type { AdaptiveConfig } from "@/types/adaptive.types";
import type { EditRecurrenceModalInput, EditRecurrenceModalProps } from "@/features/update-recurrence/view/types";
import { useEditRecurrenceModal } from "@/features/update-recurrence/hooks/use-update-recurrence";
import EditRecurrenceModalViewDesktop from "@/features/update-recurrence/view/desktop";
import EditRecurrenceModalViewMobile from "@/features/update-recurrence/view/mobile";

export const EditRecurrenceModalConfig: AdaptiveConfig<
    EditRecurrenceModalInput,
    EditRecurrenceModalProps
> = {
    views: {
        mobile: {
            hook: useEditRecurrenceModal,
            View: EditRecurrenceModalViewMobile,
        },
        desktop: {
            hook: useEditRecurrenceModal,
            View: EditRecurrenceModalViewDesktop,
        },
    },
};

export { useEditRecurrenceModal } from "@/features/update-recurrence/hooks/use-update-recurrence";
export * from "@/features/update-recurrence/view/types";
