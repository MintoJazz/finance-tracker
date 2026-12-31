"use client";

import { AdjustFormSideDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { recurrenceAmountContent } from "../content";
import type { AdjustRecurrenceAmountModalProps } from "../types";

export default function AdjustRecurrenceAmountModalViewDesktop({ name, ...props }: AdjustRecurrenceAmountModalProps) {
    return <AdjustFormSideDrawer {...props} {...recurrenceAmountContent(name)} />;
}
