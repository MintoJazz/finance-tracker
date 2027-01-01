"use client";

import * as React from "react";
import { useWatch } from "react-hook-form";
import { DatePicker, MoneyInput } from "@/components/form";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/formatters";
import type { FormFieldItem, FormFieldRow } from "@/types/form.types";
import {
    type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import { MAX_INSTALLMENTS, MIN_INSTALLMENTS } from "@/domain/installments/models/installment-form.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { ROW_CLASS } from "@/domain/installments/ui/components/form-grid";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import { paymentMethodField } from "@/domain/operations/ui/components/payment-method-field";
import { PaymentMethodSelect } from "@/domain/operations/ui/components/payment-method-picker";
import { computeInstallmentAmount } from "@/domain/installments/core/installment-split";
import { fromDateString, toDateString } from "@/features/create-installment/components/form-defaults";

type Item = FormFieldItem<InstallmentFormValues>;
type Row = FormFieldRow<InstallmentFormValues>;

/** As medidas do `Input`, que fica ao lado. */
const MONEY_INPUT_CLASS =
    "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 font-mono text-base tabular-nums transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30";

/** O que o meio escolhido faz com as parcelas: o tipo não é perguntado, sai daqui. */
function PaymentMethodHint() {
    const method = useWatch<InstallmentFormValues, "paymentMethod">({ name: "paymentMethod" });
    if (method?.kind === "CREDIT") return "As parcelas entram na fatura do cartão.";
    if (method) return "As parcelas são pagas mês a mês, com esta carteira já marcada.";
    return "Sem escolher, as parcelas são pagas mês a mês.";
}

/** Mobile: a lista aberta, numa tela só dela. */
export const createPaymentMethodListField = ({ accounts }: InstallmentFormOptions): Item =>
    paymentMethodField<InstallmentFormValues>(accounts, <PaymentMethodHint />);

/** Computador: vem antes da data, porque o cartão muda o que ela é (`installmentTypeFor`). */
export const createPaymentMethodSelectField = ({ accounts }: InstallmentFormOptions): Item => ({
    name: "paymentMethod",
    label: "Meio de pagamento",
    children: (_ctx, field) => (
        <PaymentMethodSelect
            accounts={accounts}
            placeholder="Mês a mês, escolher ao pagar"
            value={field.value as InstallmentFormValues["paymentMethod"]}
            onChange={field.onChange}
        />
    ),
});

export const createNameField = (
    placeholder: string,
    className?: string
): Item => ({
    name: "name",
    label: "Nome do parcelamento",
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

export const nameField: Item = createNameField("Ex: iPhone, Geladeira, Notebook...");

export const totalAmountField: Item = {
    name: "totalAmount",
    label: "Valor total da compra",
    children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
};

/** Valor aproximado de cada parcela, calculado a partir do total e do nº de parcelas. */
function InstallmentAmountHint() {
    const [total, count] = useWatch<
        InstallmentFormValues,
        ["totalAmount", "totalInstallments"]
    >({ name: ["totalAmount", "totalInstallments"] });
    const amount = computeInstallmentAmount(total, count);
    return (
        <>
            {count}x de{" "}
            <span className="font-mono tabular-nums">{formatMoney(amount)}</span>
        </>
    );
}

export const totalInstallmentsField: Item = {
    name: "totalInstallments",
    label: "Nº de parcelas",
    children: (_ctx, field) => (
        <Input
            type="number"
            min={MIN_INSTALLMENTS}
            max={MAX_INSTALLMENTS}
            step={1}
            placeholder="Ex: 12"
            value={typeof field.value === "number" && field.value > 0 ? field.value : ""}
            onChange={(e) =>
                field.onChange(e.target.value === "" ? "" : Number(e.target.value))
            }
            onBlur={field.onBlur}
            className="font-mono tabular-nums"
        />
    ),
};

/** Variante com o valor de cada parcela abaixo do campo (telas de uma coluna, sem desalinhar a grade). */
export const totalInstallmentsFieldWithHint: Item = {
    ...totalInstallmentsField,
    description: <InstallmentAmountHint />,
};

const dateControl = (field: {
    value: unknown;
    onChange: (v: unknown) => void;
    onBlur: () => void;
}) => (
    <DatePicker
        value={fromDateString(field.value as string | null)}
        onChange={(date) => field.onChange(toDateString(date))}
        onBlur={field.onBlur}
    />
);

/** O mesmo campo guarda a data da compra (em fatura) ou o vencimento da 1ª parcela (mês a mês). */
function DateLabel() {
    const method = useWatch<InstallmentFormValues, "paymentMethod">({ name: "paymentMethod" });
    return installmentTypeFor(method) === "INVOICE" ? "Data da compra" : "Vencimento da 1ª parcela";
}

/** Com cartão a categoria é exigida; mês a mês, vai poder ficar para o pagamento. Por ora só a mensagem muda: o schema ainda a exige sempre (`DEC-041`). */
export function CategoryPlaceholder() {
    const method = useWatch<InstallmentFormValues, "paymentMethod">({ name: "paymentMethod" });
    return installmentTypeFor(method) === "INVOICE" ? "Escolher categoria" : "Escolher ao pagar";
}

export const dateField: Item = {
    name: "purchaseDate",
    label: <DateLabel />,
    children: (_ctx, field) => dateControl(field),
};

export const valuesRow: Row = {
    className: ROW_CLASS,
    row: [totalAmountField, totalInstallmentsField],
};
