"use client";

import * as React from "react";
import { CalendarDays, Clock } from "lucide-react";
import { DatePicker } from "@/components/form/date-picker";
import { OptionPills } from "@/components/option-pills";
import { FieldLabel } from "@/components/ui/field";
import { addCivilDays, fromDateString, toCivilString, toDateString } from "@/lib/civil-date";
import { cn } from "@/lib/utils";

export interface PaymentDateFieldProps {
    label: string;
    value: string | undefined;
    onChange: (value: string) => void;
    className?: string;
}

/** O dia do pagamento, até hoje, com os atalhos dos dias mais comuns embaixo. */
export function PaymentDateField({ label, value, onChange, className }: PaymentDateFieldProps) {
    const id = React.useId();
    const today = toCivilString(new Date());
    const yesterday = addCivilDays(today, -1);
    const isFuture = !!value && value > today;

    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor={id}>{label}</FieldLabel>
                {isFuture && <span role="alert" className="text-xs font-medium text-destructive">Não pode ser futura</span>}
            </div>
            <DatePicker id={id} aria-invalid={isFuture} maxDate={new Date()} value={fromDateString(value)} onChange={(date) => onChange(toDateString(date) ?? "")} className={cn("h-9 text-sm", className)} />
            <OptionPills
                className="mt-1"
                label="Atalhos:"
                labelIcon={Clock}
                ariaLabel="Atalhos de data"
                options={[
                    { key: today, label: "Hoje", icon: CalendarDays, active: value === today },
                    { key: yesterday, label: "Ontem", icon: CalendarDays, active: value === yesterday },
                ]}
                onSelect={onChange}
            />
        </div>
    );
}
