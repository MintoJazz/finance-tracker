"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import type { AdjustRecurrenceAmountModalProps } from "../types";

export default function AdjustRecurrenceAmountModalViewMobile(
    props: AdjustRecurrenceAmountModalProps
) {
    return <AdjustFormDrawer {...props} />;
}
