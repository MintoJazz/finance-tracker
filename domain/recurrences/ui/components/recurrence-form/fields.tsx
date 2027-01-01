import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { ChoiceButtons, type ChoiceOption } from "@/components/choice-buttons";
import type * as React from "react";
import { useFormContext } from "react-hook-form";
import { ControlFirstLayout, DatePicker, MoneyInput } from "@/components/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type {
    FormField,
    FormFieldItem,
    FormFieldRow,
} from "@/types/form.types";
import type {
    RecurrenceBaseValues,
} from "@/domain/recurrences/models/recurrence-form.schema";
import { fromDateString, toDateString } from "@/lib/civil-date";
import { RecurrenceDayMonthPicker } from "@/domain/recurrences/ui/components/recurrence-form/day-month-picker";
import { RecurrenceFrequencyPills } from "@/domain/recurrences/ui/components/recurrence-form/frequency-pills";
import { RecurrenceFrequencySelect } from "@/domain/recurrences/ui/components/recurrence-form/frequency-select";
import { RecurrenceWeekdayPicker } from "@/domain/recurrences/ui/components/recurrence-form/weekday-picker";

type Direction = RecurrenceBaseValues["direction"];
type Frequency = RecurrenceBaseValues["frequency"];

const DIRECTIONS: readonly ChoiceOption<Direction>[] = [
    { value: "DEBIT", label: "A Pagar (Despesa)", icon: ArrowUpRight, tone: "negative" },
    { value: "CREDIT", label: "A Receber (Receita)", icon: ArrowDownLeft, tone: "positive" },
];

type Item = FormFieldItem<RecurrenceBaseValues>;
type Row = FormFieldRow<RecurrenceBaseValues>;

const MONEY_INPUT_CLASS =
    "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 font-mono text-base tabular-nums shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

/** Em linhas de 2 campos, mantém 2 colunas também no mobile (como no wizard). */
const KEEP_TWO_COLUMNS = "[&:has(>:nth-child(2))]:grid-cols-2";

export const natureField: Item = {
    name: "direction",
    label: "Natureza da recorrência",
    children: (_ctx, field) => <NatureControl value={field.value as Direction} onChange={field.onChange} />,
};

/** Uma receita não entra num cartão: ao trocar para receita, o cartão já escolhido sai. */
function NatureControl({ value, onChange }: { value: Direction; onChange: (direction: Direction) => void }) {
    const { getValues, setValue } = useFormContext<RecurrenceBaseValues>();
    return (
        <ChoiceButtons
            aria-label="Natureza da recorrência"
            options={DIRECTIONS}
            value={value}
            onChange={(direction) => {
                if (direction === "CREDIT" && getValues("paymentMethod")?.kind === "CREDIT") {
                    setValue("paymentMethod", null);
                    setValue("hasPaymentMethod", false);
                }
                onChange(direction);
            }}
        />
    );
}

export const createNameField = (
    placeholder: string,
    className?: string
): Item => ({
    name: "name",
    label: "Nome da recorrência",
    children: (
        <Input
            placeholder={placeholder}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            data-1p-ignore="true"
            data-lpignore="true"
            className={className}
        />
    ),
});

export const nameField: Item = createNameField("Digite o nome da recorrência");

export const amountField: Item = {
    name: "amount",
    label: "Valor recorrente",
    hidden: ({ hasAmount }) => !hasAmount,
    children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
};

export const frequencySelectField: Item = {
    name: "frequency",
    label: "Frequência",
    children: (_ctx, field) => (
        <RecurrenceFrequencySelect value={field.value as Frequency} onChange={field.onChange} />
    ),
};

export const frequencyPillsField: Item = {
    name: "frequency",
    label: "Frequência",
    children: (_ctx, field) => (
        <RecurrenceFrequencyPills value={field.value as Frequency} onChange={field.onChange} />
    ),
};

export const startDateField: Item = {
    name: "startDate",
    label: "Data de início",
    children: (_ctx, field) => (
        <DatePicker
            value={fromDateString(field.value as string | null)}
            onChange={(date) => field.onChange(toDateString(date))}
            onBlur={field.onBlur}
        />
    ),
};

/* ------------------------------ Prazos ------------------------------ */

function DayNumberInput({
    value,
    onChange,
    ...props
}: Omit<React.ComponentProps<typeof Input>, "onChange" | "value"> & {
    value: unknown;
    onChange: (v: number | "") => void;
}) {
    return (
        <Input
            type="number"
            min={1}
            max={31}
            step={1}
            value={typeof value === "number" && value > 0 ? value : ""}
            onChange={(e) => {
                const val = e.target.value;
                onChange(val === "" ? "" : Number(val));
            }}
            className="font-mono tabular-nums"
            {...props}
        />
    );
}

const isFreq =
    (...freqs: RecurrenceBaseValues["frequency"][]) =>
    (values: RecurrenceBaseValues) =>
        !freqs.includes(values.frequency);
const noClosing = (values: RecurrenceBaseValues) =>
    !values.hasCustomClosingDate;

const customClosingField: Item = {
    name: "hasCustomClosingDate",
    label: "Data de fechamento diferente do vencimento",
    layout: ControlFirstLayout,
    children: (_ctx, field) => (
        <Checkbox
            checked={Boolean(field.value)}
            onCheckedChange={(checked) => field.onChange(Boolean(checked))}
            onBlur={field.onBlur}
        />
    ),
};

const monthlyRow: Row = {
    className: KEEP_TWO_COLUMNS,
    hidden: isFreq("MONTHLY"),
    row: [
        {
            name: "dueDay",
            label: "Dia de vencimento",
            children: (_ctx, field) => (
                <DayNumberInput
                    placeholder="Ex: 10"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                />
            ),
        },
        {
            name: "closingDay",
            label: "Dia de fechamento",
            hidden: noClosing,
            children: (_ctx, field) => (
                <DayNumberInput
                    placeholder="Ex: 5"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                />
            ),
        },
    ],
};

const weeklyFields: Item[] = [
    {
        name: "dueDay",
        label: "Dia de vencimento",
        hidden: isFreq("WEEKLY"),
        children: (_ctx, field) => (
            <RecurrenceWeekdayPicker value={field.value as number | null} onChange={field.onChange} />
        ),
    },
    {
        name: "closingDay",
        label: "Dia de fechamento",
        hidden: (v) => v.frequency !== "WEEKLY" || !v.hasCustomClosingDate,
        children: (_ctx, field) => (
            <RecurrenceWeekdayPicker value={field.value as number | null} onChange={field.onChange} />
        ),
    },
];

/** O erro de "mês" aparece no campo; dia e mês são gravados juntos. */
const yearlyRow: Row = {
    className: KEEP_TWO_COLUMNS,
    hidden: isFreq("YEARLY"),
    row: [
        {
            name: "dueMonth",
            label: "Data de vencimento (dia e mês)",
            children: (_ctx, field) => (
                <YearlyDueControl onChange={field.onChange} month={field.value as number | null} />
            ),
        },
        {
            name: "closingMonth",
            label: "Data de fechamento (dia e mês)",
            hidden: noClosing,
            children: (_ctx, field) => (
                <YearlyClosingControl onChange={field.onChange} month={field.value as number | null} />
            ),
        },
    ],
};

export const deadlineFields: FormField<RecurrenceBaseValues>[] = [
    customClosingField,
    monthlyRow,
    ...weeklyFields,
    yearlyRow,
];

/** Só o vencimento, para a tela em que o fechamento é uma opção à parte: um campo, que muda com a frequência. */
export const dueDateFields: Item[] = [
    {
        name: "dueDay",
        label: "Dia de vencimento",
        hidden: (values) => values.frequency === "YEARLY",
        children: (_ctx, field) => <DueDayControl value={field.value as number | null} onChange={field.onChange} onBlur={field.onBlur} />,
    },
    { ...yearlyRow.row[0], hidden: isFreq("YEARLY") },
];

function DueDayControl({ value, onChange, onBlur, ...a11y }: { value: number | null; onChange: (day: number | "") => void; onBlur: () => void; id?: string; "aria-invalid"?: boolean }) {
    const { watch } = useFormContext<RecurrenceBaseValues>();
    if (watch("frequency") === "WEEKLY") return <RecurrenceWeekdayPicker {...a11y} value={value} onChange={onChange} />;
    return <DayNumberInput {...a11y} placeholder="Ex: 10" value={value} onChange={onChange} onBlur={onBlur} />;
}

/* ----- Controles anuais: ligam o campo de mês ao dia via form context ----- */
function YearlyDueControl({
    month,
    onChange,
}: {
    month?: number | null;
    onChange: (v: number) => void;
}) {
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    return (
        <RecurrenceDayMonthPicker
            day={watch("dueDay")}
            month={month}
            placeholder="Dia e mês"
            onChange={(d, m) => {
                setValue("dueDay", d, { shouldValidate: true });
                onChange(m);
            }}
        />
    );
}

function YearlyClosingControl({
    month,
    onChange,
}: {
    month?: number | null;
    onChange: (v: number) => void;
}) {
    const { watch, setValue } = useFormContext<RecurrenceBaseValues>();
    return (
        <RecurrenceDayMonthPicker
            day={watch("closingDay")}
            month={month}
            placeholder="Dia e mês"
            onChange={(d, m) => {
                setValue("closingDay", d, { shouldValidate: true });
                onChange(m);
            }}
        />
    );
}
