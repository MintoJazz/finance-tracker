import type { AmountAdjustmentValues } from "@/domain/agreements/models/amount-adjustment.schema";
import type { AdjustFormProps } from "@/domain/agreements/ui/blocks/adjust-form";

export interface AdjustCardLimitModalInput {
  id: number;
  name: string;
  /** Limite atual em centavos. */
  limit: number;
}

/** O que o hook entrega; o conteúdo da tela é composto em `content.ts`. */
export type AdjustCardLimitModalProps = Omit<
  AdjustFormProps<AmountAdjustmentValues>,
  "title" | "description" | "stepTitle" | "schema" | "detailsSchema" | "fields"
> & { name: string };
