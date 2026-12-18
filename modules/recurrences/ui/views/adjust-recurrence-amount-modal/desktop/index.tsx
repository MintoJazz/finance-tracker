"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceAmountModalProps } from "../types";

export default function AdjustRecurrenceAmountModalViewDesktop(
    props: AdjustRecurrenceAmountModalProps
) {
    return <AdjustFormDialog {...props} />;
}
