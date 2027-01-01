"use client";

import * as React from "react";
import { CalendarCheck } from "lucide-react";
import { useFormContext } from "react-hook-form";
import { OptionRow } from "@/components/option-rows";
import { Button } from "@/components/ui/button";
import { FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { RecurrenceBaseValues } from "@/domain/recurrences/models/recurrence-form.schema";
import { RecurrenceDayMonthCalendar } from "@/domain/recurrences/ui/components/recurrence-form/day-month-picker";
import { RecurrenceWeekdayPicker } from "@/domain/recurrences/ui/components/recurrence-form/weekday-picker";
import { describeDeadlines } from "@/domain/recurrences/ui/themes/recurrence";
import { parseMonthDay } from "@/features/create-recurrence/components/parse-month-day";

const save = { shouldDirty: true, shouldValidate: true } as const;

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

    return (
        <OptionRow
            icon={CalendarCheck}
            label="Data de fechamento"
            value={describeDeadlines({ frequency, hasCustomClosingDate, closingDay, closingMonth }).closing}
            fallback={frequency === "MONTHLY" ? "No fim do mês" : "No vencimento"}
            onClear={clear}
            isOpen={isOpen}
            onOpenChange={setIsOpen}
        >
            {frequency === "MONTHLY" && <MonthDayControl day={day} onChange={(next) => (next ? choose(next) : clear())} onDone={() => setIsOpen(false)} />}
            {frequency === "WEEKLY" && (
                <RecurrenceWeekdayPicker
                    aria-label="Dia de fechamento"
                    value={day}
                    onChange={(next) => {
                        choose(next);
                        setIsOpen(false);
                    }}
                />
            )}
            {frequency === "YEARLY" && (
                <div className="flex justify-center">
                    <RecurrenceDayMonthCalendar
                        day={day}
                        month={month}
                        onChange={(nextDay, nextMonth) => {
                            choose(nextDay, nextMonth);
                            setIsOpen(false);
                        }}
                    />
                </div>
            )}
        </OptionRow>
    );
}

function MonthDayControl({ day, onChange, onDone }: { day: number | null; onChange: (day: number | null) => void; onDone: () => void }) {
    const id = React.useId();
    return (
        <>
            <div className="flex flex-col gap-1">
                <FieldLabel htmlFor={id}>
                    Dia de fechamento
                </FieldLabel>
                <div className="flex gap-2">
                    <Input
                        id={id}
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="Ex: 5"
                        value={day ?? ""}
                        onChange={(event) => onChange(parseMonthDay(event.target.value, day))}
                        onKeyDown={(event) => {
                            if (event.key !== "Enter") return;
                            event.preventDefault();
                            onDone();
                        }}
                        className="h-9 font-mono tabular-nums"
                    />
                    <Button type="button" size="lg" onClick={onDone}>
                        Pronto
                    </Button>
                </div>
            </div>
            <FieldDescription>O ciclo vai do dia seguinte ao fechamento até o próximo fechamento.</FieldDescription>
        </>
    );
}
