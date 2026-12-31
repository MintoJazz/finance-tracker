"use client";

import { AdjustFormSideDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardDeadlinesContent } from "../content";
import type { AdjustCardDeadlinesModalProps } from "../types";

export default function AdjustCardDeadlinesModalViewDesktop({ name, ...props }: AdjustCardDeadlinesModalProps) {
  return <AdjustFormSideDrawer {...props} {...cardDeadlinesContent(name)} />;
}
