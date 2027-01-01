"use client";

import * as React from "react";
import { useFormContext } from "react-hook-form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type {
    RecurrenceBaseValues,
    RecurrenceFormFrequency,
} from "@/domain/recurrences/models/recurrence-form.schema";
import { RECURRENCE_FORM_FREQUENCY_OPTIONS } from "@/domain/recurrences/ui/themes/recurrence";
import { applyFrequencyDefaults } from "./frequency-defaults";

interface Props extends Omit<React.ComponentProps<typeof SelectTrigger>, "onChange" | "value"> {
    value?: RecurrenceFormFrequency;
    onChange: (value: RecurrenceFormFrequency) => void;
}

/** Seleção de frequência em dropdown (form desktop). Ajusta os prazos ao trocar. */
export function RecurrenceFrequencySelect({ value, onChange, ...props }: Props) {
    const { setValue } = useFormContext<RecurrenceBaseValues>();

    return (
        <Select
            value={value}
            items={RECURRENCE_FORM_FREQUENCY_OPTIONS}
            onValueChange={(next) => {
                if (!next) return;
                const freq = next as RecurrenceFormFrequency;
                applyFrequencyDefaults(freq, value, setValue);
                // O fechamento escolhido era o da outra frequência: volta ao padrão, em vez de virar um dia que ninguém escolheu.
                if (freq !== value) setValue("hasCustomClosingDate", false);
                onChange(freq);
            }}
        >
            <SelectTrigger className="h-9 w-full" {...props}>
                <SelectValue placeholder="Selecione" />
            </SelectTrigger>
            <SelectContent>
                {RECURRENCE_FORM_FREQUENCY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                        {o.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
