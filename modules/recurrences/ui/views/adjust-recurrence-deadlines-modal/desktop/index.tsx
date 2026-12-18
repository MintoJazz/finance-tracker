"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceDeadlinesModalProps } from "../types";

export default function AdjustRecurrenceDeadlinesModalViewDesktop(
    props: AdjustRecurrenceDeadlinesModalProps
) {
    return <AdjustFormDialog {...props} />;
}
