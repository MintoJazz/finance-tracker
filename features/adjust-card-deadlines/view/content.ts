import { cardDeadlinesAdjustFields } from "@/features/adjust-card-deadlines/components/fields";
import {
  CardDeadlinesAdjustmentSchema,
  CardDeadlinesDetailsSchema,
} from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";

export const cardDeadlinesContent = (name: string) => ({
  title: "Ajustar prazos",
  description: `Ajuste o fechamento e o vencimento da fatura de ${name}. Defina quando começa a valer.`,
  stepTitle: "Prazos",
  schema: CardDeadlinesAdjustmentSchema,
  detailsSchema: CardDeadlinesDetailsSchema,
  fields: cardDeadlinesAdjustFields,
});
