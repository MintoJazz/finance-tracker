"use client";

import { AdjustFormSideDrawer } from "@/domain/agreements/ui/blocks/adjust-form";
import { cardLimitContent } from "../content";
import type { AdjustCardLimitModalProps } from "../types";

export default function AdjustCardLimitModalViewDesktop({ name, ...props }: AdjustCardLimitModalProps) {
  return <AdjustFormSideDrawer {...props} {...cardLimitContent(name)} />;
}
