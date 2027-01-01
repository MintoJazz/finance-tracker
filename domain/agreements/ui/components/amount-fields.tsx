import { MoneyInput } from "@/components/form";
import type { FormField } from "@/types/form.types";
import type { AmountAdjustmentValues } from "../../models/amount-adjustment.schema";

const MONEY_INPUT_CLASS =
    "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 font-mono text-base tabular-nums shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

/** Campo do novo valor de um contrato; o nome do valor vem de quem usa. */
export const amountAdjustFields = (label: string, description?: string): FormField<AmountAdjustmentValues>[] => [
    {
        name: "amount",
        label,
        description,
        children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
    },
];
