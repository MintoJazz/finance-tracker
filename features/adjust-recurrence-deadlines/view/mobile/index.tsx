"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceDeadlinesModalProps } from "@/features/adjust-recurrence-deadlines/view/types";

export default function AdjustRecurrenceDeadlinesModalViewMobile(
    props: AdjustRecurrenceDeadlinesModalProps
) {
    return <AdjustFormDrawer {...props} />;
}
