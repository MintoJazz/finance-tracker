import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useEditOneTimeDesktop, useEditOneTimeMobile } from "../hooks/use-update-one-time";
import EditOneTimeModalViewDesktop from "./desktop";
import EditOneTimeModalViewMobile from "./mobile";
import type { EditOneTimeModalInput, EditOneTimeModalProps } from "./types";

export const EditOneTimeModalConfig: AdaptiveConfig<EditOneTimeModalInput, EditOneTimeModalProps> = {
    views: {
        mobile: { hook: useEditOneTimeMobile, View: EditOneTimeModalViewMobile },
        desktop: { hook: useEditOneTimeDesktop, View: EditOneTimeModalViewDesktop },
    },
};
