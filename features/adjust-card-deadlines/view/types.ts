import type { CardDeadlinesAdjustmentValues } from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";
import type { AdjustFormProps } from "@/domain/agreements/ui/blocks/adjust-form";

export interface AdjustCardDeadlinesModalInput {
  id: number;
  name: string;
  closingDay: number;
  dueDay: number;
}

/** O que o hook entrega; o conteúdo da tela é composto em `content.ts`. */
export type AdjustCardDeadlinesModalProps = Omit<
  AdjustFormProps<CardDeadlinesAdjustmentValues>,
  "title" | "description" | "stepTitle" | "schema" | "detailsSchema" | "fields"
> & { name: string };
