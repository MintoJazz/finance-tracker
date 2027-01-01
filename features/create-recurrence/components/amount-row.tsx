"use client";

import { CircleDollarSign } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { MoneyInput } from "@/components/form";
import { ROW_INPUT_CLASS, TypedOptionRow } from "@/components/option-rows";
import type { RecurrenceBaseValues } from "@/domain/recurrences/models/recurrence-form.schema";
import { formatMoney } from "@/lib/formatters";

const save = { shouldDirty: true, shouldValidate: true } as const;

/** O valor no bloco "Opcional": a conta que varia fica sem um, e zero é o mesmo que não ter (`DEC-042`). */
export function AmountRow() {
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    const [direction, hasAmount, amount] = watch(["direction", "hasAmount", "amount"]);

    const change = (next: number) => {
        setValue("amount", next, save);
        setValue("hasAmount", next > 0, save);
    };

    return (
        <TypedOptionRow
            icon={CircleDollarSign}
            label="Valor recorrente"
            value={hasAmount ? formatMoney(amount) : null}
            fallback={direction === "CREDIT" ? "Informar ao receber" : "Informar ao pagar"}
            onClear={() => change(0)}
        >
            {(id) => <MoneyInput id={id} value={hasAmount ? amount : 0} onChange={change} className={ROW_INPUT_CLASS} />}
        </TypedOptionRow>
    );
}
