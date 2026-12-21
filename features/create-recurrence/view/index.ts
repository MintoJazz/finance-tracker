import type { AdaptiveConfig } from "@/types/adaptive.types";
import type {
    CreateRecurrenceModalInput,
    CreateRecurrenceModalProps,
} from "@/features/create-recurrence/view/types";
import { useCreateRecurrenceModal } from "@/features/create-recurrence/hooks/use-create-recurrence";
import CreateRecurrenceModalViewDesktop from "@/features/create-recurrence/view/desktop";
import CreateRecurrenceModalViewMobile from "@/features/create-recurrence/view/mobile";

export const CreateRecurrenceModalConfig: AdaptiveConfig<
    CreateRecurrenceModalInput,
    CreateRecurrenceModalProps
> = {
    views: {
        mobile: {
            hook: useCreateRecurrenceModal,
            View: CreateRecurrenceModalViewMobile,
        },
        desktop: {
            hook: useCreateRecurrenceModal,
            View: CreateRecurrenceModalViewDesktop,
        },
    },
};

export { useCreateRecurrenceModal } from "@/features/create-recurrence/hooks/use-create-recurrence";
export * from "@/features/create-recurrence/view/types";
