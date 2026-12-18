"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardDeadlinesContent } from "./content";
import type { AdjustCardDeadlinesModalProps } from "./types";

export default function AdjustCardDeadlinesModalViewMobile({ name, ...props }: AdjustCardDeadlinesModalProps) {
  return <AdjustFormDrawer {...props} {...cardDeadlinesContent(name)} />;
}
