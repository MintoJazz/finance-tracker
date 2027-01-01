import type { AmountAdjustmentValues } from "@/domain/agreements/models/amount-adjustment.schema";
import type { AdjustFormProps } from "@/domain/agreements/ui/blocks/adjust-form";

export interface AdjustRecurrenceAmountModalInput {
    id: number;
    name: string;
    /** Valor atual em centavos; `null` sem valor definido. */
    currentAmount: number | null;
}

/** O que o hook entrega; o conteúdo da tela é composto em `content.ts`. */
export type AdjustRecurrenceAmountModalProps = Omit<
    AdjustFormProps<AmountAdjustmentValues>,
    "title" | "description" | "stepTitle" | "schema" | "detailsSchema" | "fields"
> & { name: string };
