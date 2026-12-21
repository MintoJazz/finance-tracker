"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import { recurrenceAmountContent } from "./content";
import type { AdjustRecurrenceAmountModalProps } from "./types";

export default function AdjustRecurrenceAmountModalViewDesktop({ name, ...props }: AdjustRecurrenceAmountModalProps) {
    return <AdjustFormDialog {...props} {...recurrenceAmountContent(name)} />;
}
