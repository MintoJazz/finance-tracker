"use client";

import * as React from "react";
import { CircleDollarSign } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { MoneyInput } from "@/components/form";
import { OptionRow } from "@/components/option-rows";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldLabel } from "@/components/ui/field";
import type { RecurrenceBaseValues } from "@/domain/recurrences/models/recurrence-form.schema";
import { MONEY_INPUT_CLASS } from "@/domain/recurrences/ui/components/recurrence-form/fields";
import { formatMoney } from "@/lib/formatters";

const save = { shouldDirty: true, shouldValidate: true } as const;

/** O valor no bloco "Opcional": a conta que varia fica sem um, e zero é o mesmo que não ter (`DEC-042`). */
export function AmountRow() {
    const id = React.useId();
    const [isOpen, setIsOpen] = React.useState(false);
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    const [direction, hasAmount, amount] = watch(["direction", "hasAmount", "amount"]);
    const verb = direction === "CREDIT" ? "receber" : "pagar";

    const change = (next: number) => {
        setValue("amount", next, save);
        setValue("hasAmount", next > 0, save);
    };

    return (
        <OptionRow
            icon={CircleDollarSign}
            label="Valor recorrente"
            value={hasAmount ? formatMoney(amount) : null}
            fallback={`Informar ao ${verb}`}
            onClear={() => change(0)}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
        >
            <div className="flex flex-col gap-1">
                <FieldLabel htmlFor={id}>
                    Valor recorrente
                </FieldLabel>
                <div className="flex gap-2">
                    <MoneyInput
                        id={id}
                        placeholder="R$ 0,00"
                        value={hasAmount ? amount : 0}
                        onChange={change}
                        onKeyDown={(event) => {
                            if (event.key !== "Enter") return;
                            event.preventDefault();
                            setIsOpen(false);
                        }}
                        className={MONEY_INPUT_CLASS}
                    />
                    <Button type="button" size="lg" onClick={() => setIsOpen(false)}>
                        Pronto
                    </Button>
                </div>
            </div>
            <FieldDescription>Sem ele, o valor é informado ao {verb} e fica fora dos totais até lá.</FieldDescription>
        </OptionRow>
    );
}
