"use client";

import { useFormContext } from "react-hook-form";
import { AmountOptionRow } from "@/domain/agreements/ui/components/amount-option-row";
import type { RecurrenceBaseValues } from "@/domain/recurrences/models/recurrence-form.schema";

const save = { shouldDirty: true, shouldValidate: true } as const;

/** O valor no bloco "Opcional": a conta que varia fica sem um (`DEC-042`). */
export function AmountRow() {
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    const [direction, hasAmount, amount] = watch(["direction", "hasAmount", "amount"]);

    return (
        <AmountOptionRow
            label="Valor recorrente"
            isIncome={direction === "CREDIT"}
            value={hasAmount ? amount : 0}
            onChange={(next) => {
                setValue("amount", next, save);
                setValue("hasAmount", next > 0, save);
            }}
        />
    );
}
