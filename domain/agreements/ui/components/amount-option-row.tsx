"use client";

import { CircleDollarSign } from "lucide-react";
import { MoneyInput } from "@/components/form";
import { ROW_INPUT_CLASS, TypedOptionRow } from "@/components/option-rows";
import { formatMoney } from "@/lib/formatters";

interface Props {
    label: string;
    isIncome: boolean;
    /** Zero é o mesmo que não ter valor (`DEC-042`). */
    value: number;
    onChange: (amount: number) => void;
}

/** O valor no bloco "Opcional" de um acordo que pode ficar sem um até pagar. */
export function AmountOptionRow({ label, isIncome, value, onChange }: Props) {
    return (
        <TypedOptionRow
            icon={CircleDollarSign}
            label={label}
            value={value > 0 ? formatMoney(value) : null}
            fallback={isIncome ? "Informar ao receber" : "Informar ao pagar"}
            onClear={() => onChange(0)}
        >
            {(id) => <MoneyInput id={id} value={value} onChange={onChange} className={ROW_INPUT_CLASS} />}
        </TypedOptionRow>
    );
}
