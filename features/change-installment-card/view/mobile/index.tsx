"use client";

import { CardWizardMobile } from "@/features/change-installment-card/blocks/card-wizard/mobile";
import type { ChangeInstallmentCardModalProps } from "@/features/change-installment-card/view/types";

export default function ChangeInstallmentCardModalViewMobile(props: ChangeInstallmentCardModalProps) {
    return <CardWizardMobile {...props} />;
}
