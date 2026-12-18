"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceDeadlinesModalProps } from "../types";

export default function AdjustRecurrenceDeadlinesModalViewMobile(
    props: AdjustRecurrenceDeadlinesModalProps
) {
    return <AdjustFormDrawer {...props} />;
}
