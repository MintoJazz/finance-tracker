"use client";

import { DeadlinesWizardMobile } from "@/features/adjust-installment-deadlines/blocks/deadlines-wizard/mobile";
import type { AdjustInstallmentDeadlinesModalProps } from "@/features/adjust-installment-deadlines/view/types";

export default function AdjustInstallmentDeadlinesModalViewMobile(props: AdjustInstallmentDeadlinesModalProps) {
    return <DeadlinesWizardMobile {...props} />;
}
