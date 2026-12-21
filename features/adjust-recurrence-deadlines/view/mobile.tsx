"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { recurrenceDeadlinesContent } from "./content";
import type { AdjustRecurrenceDeadlinesModalProps } from "./types";

export default function AdjustRecurrenceDeadlinesModalViewMobile({ name, ...props }: AdjustRecurrenceDeadlinesModalProps) {
    return <AdjustFormDrawer {...props} {...recurrenceDeadlinesContent(name)} />;
}
