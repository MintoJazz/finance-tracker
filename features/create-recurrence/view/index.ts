import { useCreateRecurrenceDesktop, useCreateRecurrenceMobile } from "@/features/create-recurrence/hooks/use-create-recurrence";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import CreateRecurrenceModalViewDesktop from "./desktop";
import CreateRecurrenceModalViewMobile from "./mobile";
import type { CreateRecurrenceModalInput, CreateRecurrenceModalProps } from "./types";

export const CreateRecurrenceModalConfig: AdaptiveConfig<CreateRecurrenceModalInput, CreateRecurrenceModalProps> = {
    views: {
        mobile: { hook: useCreateRecurrenceMobile, View: CreateRecurrenceModalViewMobile },
        desktop: { hook: useCreateRecurrenceDesktop, View: CreateRecurrenceModalViewDesktop },
    },
};
