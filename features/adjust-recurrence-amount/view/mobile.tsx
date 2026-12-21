"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { recurrenceAmountContent } from "./content";
import type { AdjustRecurrenceAmountModalProps } from "./types";

export default function AdjustRecurrenceAmountModalViewMobile({ name, ...props }: AdjustRecurrenceAmountModalProps) {
    return <AdjustFormDrawer {...props} {...recurrenceAmountContent(name)} />;
}
