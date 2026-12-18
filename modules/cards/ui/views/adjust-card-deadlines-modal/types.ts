import type { AdjustFormProps } from "@/modules/agreements/ui/components/adjust-form";
import type { CardDeadlinesAdjustmentValues } from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";

export interface AdjustCardDeadlinesModalInput {
    id: number;
    name: string;
    closingDay: number;
    dueDay: number;
}

export type AdjustCardDeadlinesModalProps =
    AdjustFormProps<CardDeadlinesAdjustmentValues>;
