import { DatePicker, MoneyInput } from "@/components/form";
import { Input } from "@/components/ui/input";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { AccountEntityPicker } from "@/domain/operations/ui/components/account-entity-picker";
import { fromDateString, toDateString } from "@/lib/civil-date";
import { formatMoney } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";
import type { EditOneTimeFormValues } from "../schemas/update-one-time.schema";

type Item = FormFieldItem<EditOneTimeFormValues>;

export const descriptionField: Item = {
    name: "description",
    label: "Descrição",
    children: <Input placeholder="Ex: Conserto do carro" autoComplete="off" className="h-9 text-base sm:text-sm" />,
};

export const dateField: Item = {
    name: "dueDate",
    label: "Data",
    children: (_ctx, field) => (
        <DatePicker value={fromDateString(field.value as string | null)} onChange={(date) => field.onChange(toDateString(date) ?? "")} onBlur={field.onBlur} className="h-9 text-sm" />
    ),
};

export const accountField = (accounts: readonly AccountOption[], variant: "carousel" | "grid"): Item => ({
    name: "accountId",
    label: "Meio de pagamento",
    children: (_ctx, field) => (
        <AccountEntityPicker accounts={accounts} variant={variant} isOptional value={field.value as number | null} onChange={(account) => field.onChange(account?.id ?? null)} />
    ),
});

export const amountField = (paid: number): Item => ({
    name: "amount",
    label: "Valor",
    description: paid > 0 ? `Já foi pago ${formatMoney(paid)}.` : undefined,
    children: (
        <MoneyInput className="h-13 w-full rounded-lg border border-input bg-transparent px-3.5 font-mono text-xl font-bold tabular-nums transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-invalid:border-destructive dark:bg-input/30" />
    ),
});
