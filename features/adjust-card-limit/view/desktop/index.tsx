"use client";

import { AdjustFormDialog } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardLimitContent } from "./content";
import type { AdjustCardLimitModalProps } from "./types";

export default function AdjustCardLimitModalViewDesktop({ name, ...props }: AdjustCardLimitModalProps) {
  return <AdjustFormDialog {...props} {...cardLimitContent(name)} />;
}
