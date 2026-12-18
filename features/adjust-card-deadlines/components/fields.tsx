import { DayInput } from "@/domain/cards/ui/components/day-input";
import type { CardDeadlinesAdjustmentValues } from "@/features/adjust-card-deadlines/schemas/adjust-card-deadlines.schema";
import type { FormField } from "@/types/form.types";

/** Ciclo da fatura: uma CycleRule mensal, com fechamento obrigatório. */
export const cardDeadlinesAdjustFields: FormField<CardDeadlinesAdjustmentValues>[] = [
  {
    name: "dueDay",
    label: "Dia de vencimento",
    description: "Dia do mês em que a fatura vence (1 a 31).",
    children: (_ctx, field) => (
      <DayInput placeholder="Ex: 10" value={field.value} onChange={field.onChange} />
    ),
  },
  {
    name: "closingDay",
    label: "Dia de fechamento",
    description: "Dia do mês em que a fatura fecha (1 a 31).",
    children: (_ctx, field) => (
      <DayInput placeholder="Ex: 1" value={field.value} onChange={field.onChange} />
    ),
  },
];
