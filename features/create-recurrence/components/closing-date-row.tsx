"use client";

import * as React from "react";
import { CalendarCheck } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { OptionPickerRow, ROW_INPUT_CLASS, TypedOptionRow } from "@/components/option-rows";
import type { RecurrenceBaseValues } from "@/domain/recurrences/models/recurrence-form.schema";
import { describeDeadlines, RECURRENCE_WEEKDAY_LABELS, WEEKDAY_ORDER } from "@/domain/recurrences/ui/themes/recurrence";
import { maskDayMonth, parseDayMonth, parseMonthDay } from "@/features/create-recurrence/components/parse-month-day";

const save = { shouldDirty: true, shouldValidate: true } as const;
const WEEKDAY_OPTIONS = WEEKDAY_ORDER.map((day) => ({ id: day, label: RECURRENCE_WEEKDAY_LABELS[day] }));

/** O fechamento no bloco "Opcional": sem ele, o ciclo mensal é o mês do calendário, e os outros fecham no vencimento. */
export function ClosingDateRow() {
    const [isOpen, setIsOpen] = React.useState(false);
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    const [frequency, hasCustomClosingDate, closingDay, closingMonth] = watch(["frequency", "hasCustomClosingDate", "closingDay", "closingMonth"]);
    const day = hasCustomClosingDate ? (closingDay ?? null) : null;
    const month = hasCustomClosingDate ? (closingMonth ?? null) : null;

    const choose = (nextDay: number, nextMonth?: number) => {
        if (nextMonth) setValue("closingMonth", nextMonth, save);
        setValue("closingDay", nextDay, save);
        setValue("hasCustomClosingDate", true, save);
    };
    const clear = () => setValue("hasCustomClosingDate", false, save);

    const row = {
        icon: CalendarCheck,
        label: "Data de fechamento",
        value: describeDeadlines({ frequency, hasCustomClosingDate, closingDay, closingMonth }).closing,
        fallback: frequency === "MONTHLY" ? "No fim do mês" : "No vencimento",
        onClear: clear,
    };

    if (frequency === "WEEKLY") {
        return (
            <OptionPickerRow
                {...row}
                options={WEEKDAY_OPTIONS}
                selectedId={day}
                onSelect={(id) => choose(Number(id))}
                isOpen={isOpen}
                onOpenChange={setIsOpen}
                searchPlaceholder="Buscar dia..."
                emptyMessage="Nenhum dia encontrado"
            />
        );
    }

    return (
        <TypedOptionRow key={frequency} {...row}>
            {(id) =>
                frequency === "YEARLY" ? (
                    <DayMonthInput id={id} day={day} month={month} onChange={choose} onClear={clear} />
                ) : (
                    <input
                        id={id}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="Dia"
                        value={day ?? ""}
                        onChange={(event) => {
                            const next = parseMonthDay(event.target.value, day);
                            if (next) choose(next);
                            else clear();
                        }}
                        className={ROW_INPUT_CLASS}
                    />
                )
            }
        </TypedOptionRow>
    );
}

interface DayMonthInputProps {
    id: string;
    day: number | null;
    month: number | null;
    onChange: (day: number, month: number) => void;
    onClear: () => void;
}

/** A data só vale depois de completa; sair antes disso mantém a que estava. */
function DayMonthInput({ id, day, month, onChange, onClear }: DayMonthInputProps) {
    const [text, setText] = React.useState(() => (day && month ? [day, month].map((part) => String(part).padStart(2, "0")).join("/") : ""));
    return (
        <input
            id={id}
            inputMode="numeric"
            autoComplete="off"
            placeholder="dd/mm"
            value={text}
            onChange={(event) => {
                const next = maskDayMonth(event.target.value);
                const date = parseDayMonth(next);
                setText(next);
                if (date) onChange(date.day, date.month);
                else if (!next) onClear();
            }}
            className={ROW_INPUT_CLASS}
        />
    );
}
