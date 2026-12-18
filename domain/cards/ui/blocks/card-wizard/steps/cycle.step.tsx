import * as React from "react"
import { DayInput } from "@/domain/cards/ui/components/day-input";
import type { WizardStep } from "@/components/wizard"
import {
  CardFormSchema,
  type CardFormValues,
} from "@/domain/cards/models/card.schema"

export const cardCycleStepSchema = CardFormSchema.pick({ closingDay: true, dueDay: true })

export const cardCycleStep: WizardStep<CardFormValues> = {
  id: "cycle",
  title: "Ciclo da Fatura",
  schema: cardCycleStepSchema,
  fields: [
    {
      name: "closingDay",
      label: "Dia de fechamento",
      description: "Dia do mês em que a fatura fecha (1 a 31).",
      children: (_ctx, field) => (
        <DayInput placeholder="Ex: 1" value={field.value} onChange={field.onChange} />
      ),
    },
    {
      name: "dueDay",
      label: "Dia de vencimento",
      description: "Dia do mês em que a fatura vence (1 a 31).",
      children: (_ctx, field) => (
        <DayInput placeholder="Ex: 10" value={field.value} onChange={field.onChange} />
      ),
    },
  ],
}
