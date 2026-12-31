"use client";

import { AdjustFormSideDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { recurrenceDeadlinesContent } from "../content";
import type { AdjustRecurrenceDeadlinesModalProps } from "../types";

export default function AdjustRecurrenceDeadlinesModalViewDesktop({ name, ...props }: AdjustRecurrenceDeadlinesModalProps) {
    return <AdjustFormSideDrawer {...props} {...recurrenceDeadlinesContent(name)} />;
}
