"use client";

import { AdjustFormDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardLimitContent } from "./content";
import type { AdjustCardLimitModalProps } from "./types";

export default function AdjustCardLimitModalViewMobile({ name, ...props }: AdjustCardLimitModalProps) {
  return <AdjustFormDrawer {...props} {...cardLimitContent(name)} />;
}
