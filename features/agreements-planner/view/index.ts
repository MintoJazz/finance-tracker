import {
    useAgreementsPlanner,
    type AgreementsPlannerProps,
} from "@/features/agreements-planner/hooks/use-agreements-planner";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import AgreementsPlannerViewDesktop from "./desktop";
import AgreementsPlannerViewMobile from "./mobile";
import type { AgreementsPlannerInput } from "./types";

/** Desktop e mobile usam o mesmo hook: não há diferença de dados entre eles. */
export const AgreementsPlannerConfig: AdaptiveConfig<AgreementsPlannerInput, AgreementsPlannerProps> = {
    views: {
        mobile: { hook: useAgreementsPlanner, View: AgreementsPlannerViewMobile },
        desktop: { hook: useAgreementsPlanner, View: AgreementsPlannerViewDesktop },
    },
};
