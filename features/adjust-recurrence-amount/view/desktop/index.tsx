"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceAmountModalProps } from "@/features/adjust-recurrence-amount/view/types";

export default function AdjustRecurrenceAmountModalViewDesktop(
    props: AdjustRecurrenceAmountModalProps
) {
    return <AdjustFormDialog {...props} />;
}
