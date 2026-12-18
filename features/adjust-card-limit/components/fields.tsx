import { MoneyInput } from "@/components/form";
import type { CardLimitAdjustmentValues } from "@/features/adjust-card-limit/schemas/adjust-card-limit.schema";
import type { FormField } from "@/types/form.types";

/** Limite do cartão: um AgreementAmountEntry. */
export const cardLimitAdjustFields: FormField<CardLimitAdjustmentValues>[] = [
  {
    name: "amount",
    label: "Novo limite",
    children: (
      <MoneyInput
        placeholder="R$ 0,00"
        className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1.5 text-sm font-semibold shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-mono tabular-nums"
      />
    ),
  },
];
