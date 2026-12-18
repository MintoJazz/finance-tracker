"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardDeadlinesContent } from "./content";
import type { AdjustCardDeadlinesModalProps } from "./types";

export default function AdjustCardDeadlinesModalViewDesktop({ name, ...props }: AdjustCardDeadlinesModalProps) {
  return <AdjustFormDialog {...props} {...cardDeadlinesContent(name)} />;
}
