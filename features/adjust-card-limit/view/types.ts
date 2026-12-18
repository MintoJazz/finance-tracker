import type { CardLimitAdjustmentValues } from "@/features/adjust-card-limit/schemas/adjust-card-limit.schema";
import type { AdjustFormProps } from "@/modules/agreements/ui/components/adjust-form";

export interface AdjustCardLimitModalInput {
  id: number;
  name: string;
  /** Limite atual em centavos. */
  limit: number;
}

export type AdjustCardLimitModalProps = AdjustFormProps<CardLimitAdjustmentValues>;
