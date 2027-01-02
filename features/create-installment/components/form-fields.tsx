"use client";

import * as React from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { DatePicker, MONEY_INPUT_CLASS, MoneyInput } from "@/components/form";
import { Input } from "@/components/ui/input";
import { formatCivilMonthYear, formatMoney } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";
import {
    paymentMethodOf,
    type InstallmentFormValues,
} from "@/features/create-installment/schemas/create-installment.schema";
import { firstInvoiceOf, MAX_INSTALLMENTS, MIN_INSTALLMENTS } from "@/domain/installments/models/installment-form.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import { AmountEntry } from "@/domain/installments/ui/components/amount-entry";
import { CountStepper } from "@/domain/installments/ui/components/count-stepper";
import { EditModeToggle } from "@/domain/installments/ui/components/edit-mode-toggle";
import { ValuesBadge } from "@/domain/installments/ui/components/values-badge";
import { installmentTypeFor } from "@/domain/installments/core/installment-status";
import { paymentMethodField } from "@/domain/operations/ui/components/payment-method-field";
import { PaymentMethodSelect } from "@/domain/operations/ui/components/payment-method-picker";
import { resolveTotalAmount, switchAmountMode } from "@/domain/installments/core/installment-amount-mode";
import { computeInstallmentAmount, computeLastInstallmentDate } from "@/domain/installments/core/installment-split";
import { fromDateString, toDateString } from "@/features/create-installment/components/form-defaults";

type Item = FormFieldItem<InstallmentFormValues>;

/** O que o meio escolhido faz com as parcelas: o tipo não é perguntado, sai daqui. */
function PaymentMethodHint() {
    const method = useWatch<InstallmentFormValues, "paymentMethod">({ name: "paymentMethod" });
    if (method?.kind === "CREDIT") return "As parcelas entram na fatura do cartão.";
    if (method) return "As parcelas são pagas mês a mês, com esta carteira já marcada.";
    return "No cartão, as parcelas entram na fatura. Com uma carteira, são pagas mês a mês.";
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

export const isByParcel = ({ amountMode }: Pick<InstallmentFormValues, "amountMode">) => amountMode === "INSTALLMENT_AMOUNT";

/** O modo do valor; trocar leva o que já foi digitado. */
function useAmountMode() {
    const { getValues, setValue } = useFormContext<InstallmentFormValues>();
    const mode = useWatch<InstallmentFormValues, "amountMode">({ name: "amountMode" }) ?? "TOTAL_AMOUNT";
    const setMode = (next: typeof mode) => {
        if (next === mode) return;
        const values = switchAmountMode(getValues(), next);
        setValue("totalAmount", values.totalAmount, { shouldDirty: true });
        setValue("installmentAmount", values.installmentAmount, { shouldDirty: true });
        setValue("amountMode", values.amountMode, { shouldDirty: true });
    };
    return { mode, setMode };
}

function AmountModeControl() {
    const { mode, setMode } = useAmountMode();
    return <EditModeToggle value={mode} onChange={setMode} labels={{ unit: "Valor da parcela", total: "Valor total" }} buttonClassName="px-3 py-1.5" />;
}

const amountModeField: Item = {
    name: "amountMode",
    children: () => <AmountModeControl />,
};

const installmentAmountField: Item = {
    name: "installmentAmount",
    label: "Valor da parcela",
    hidden: (values) => !isByParcel(values),
    children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
};

const totalAmountField: Item = {
    name: "totalAmount",
    hidden: isByParcel,
    label: "Valor total da compra",
    children: <MoneyInput placeholder="R$ 0,00" className={MONEY_INPUT_CLASS} />,
};

/** O valor que não foi digitado: o de cada parcela ou, por ela, o total. */
function InstallmentAmountHint() {
    const [amountMode, totalAmount, installmentAmount, count] = useWatch<
        InstallmentFormValues,
        ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"]
    >({ name: ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"] });
    const total = resolveTotalAmount({ amountMode, totalAmount, installmentAmount, totalInstallments: count });
    if (isByParcel({ amountMode })) {
        return (
            <>
                Total de{" "}
                <span className="font-mono tabular-nums">{formatMoney(total)}</span>
            </>
        );
    }
    const amount = computeInstallmentAmount(total, count);
    return (
        <>
            {count}x de{" "}
            <span className="font-mono tabular-nums">{formatMoney(amount)}</span>
        </>
    );
}

const totalInstallmentsField: Item = {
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

/** Variante com o valor que não foi digitado abaixo do campo. */
const totalInstallmentsFieldWithHint: Item = {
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
    const [hasPaymentMethod, paymentMethod] = useWatch<InstallmentFormValues, ["hasPaymentMethod", "paymentMethod"]>({ name: ["hasPaymentMethod", "paymentMethod"] });
    return installmentTypeFor(paymentMethodOf({ hasPaymentMethod, paymentMethod })) === "INVOICE" ? "Data da compra" : "Vencimento da 1ª parcela";
}

/** Com cartão a categoria é exigida; mês a mês, pode ficar para o primeiro pagamento (`isCategoryRequired`). */
export function CategoryPlaceholder() {
    const method = useWatch<InstallmentFormValues, "paymentMethod">({ name: "paymentMethod" });
    return installmentTypeFor(method) === "INVOICE" ? "Escolher categoria" : "Escolher ao pagar";
}

export const dateField: Item = {
    name: "purchaseDate",
    label: <DateLabel />,
    children: (_ctx, field) => dateControl(field),
};

/** Computador: o valor, do jeito que se prefere digitar, e em quantas vezes. */
export const valuesFields: Item[] = [amountModeField, totalAmountField, installmentAmountField, totalInstallmentsFieldWithHint];

/** Celular: o resumo do que já foi preenchido, no topo das duas etapas. */
function LiveValuesBadge() {
    const [amountMode, totalAmount, installmentAmount, count] = useWatch<
        InstallmentFormValues,
        ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"]
    >({ name: ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"] });
    const total = resolveTotalAmount({ amountMode, totalAmount, installmentAmount, totalInstallments: count });
    return <ValuesBadge totalInstallments={count} installmentAmount={computeInstallmentAmount(total, count)} totalAmount={total} />;
}

/** O mês da última parcela, contando da fatura escolhida ou da data do formulário, que começa em hoje. */
function ExpectedEnd() {
    const [hasPaymentMethod, paymentMethod, firstInvoice, purchaseDate, count] = useWatch<
        InstallmentFormValues,
        ["hasPaymentMethod", "paymentMethod", "firstInvoice", "purchaseDate", "totalInstallments"]
    >({ name: ["hasPaymentMethod", "paymentMethod", "firstInvoice", "purchaseDate", "totalInstallments"] });
    const invoice = firstInvoiceOf({ paymentMethod: paymentMethodOf({ hasPaymentMethod, paymentMethod }), firstInvoice });
    const endsAt = computeLastInstallmentDate(invoice?.dueDate ?? purchaseDate, count);
    return (
        <>
            Término previsto: <strong className="font-mono font-medium text-foreground">{formatCivilMonthYear(endsAt)}</strong>
        </>
    );
}

interface AmountStepProps {
    value: number | undefined;
    onChange: (value: number) => void;
}

function AmountStepControl({ value, onChange }: AmountStepProps) {
    const { mode, setMode } = useAmountMode();
    return (
        <div className="flex flex-col gap-2">
            <LiveValuesBadge />
            <AmountEntry mode={mode} value={value ?? 0} onValueChange={onChange} onModeChange={setMode} />
        </div>
    );
}

const amountStepField = (name: "totalAmount" | "installmentAmount", hidden: Item["hidden"]): Item => ({
    name,
    hidden,
    children: (_ctx, field) => <AmountStepControl value={field.value as number | undefined} onChange={field.onChange} />,
});

/** Celular: a quantidade numa etapa e o valor na seguinte, com os mesmos campos de "Ajustar valores e parcelas". */
export const countStepFields: Item[] = [
    {
        name: "totalInstallments",
        children: (_ctx, field) => (
            <div className="flex flex-col gap-2">
                <LiveValuesBadge />
                <CountStepper value={Number(field.value) || MIN_INSTALLMENTS} min={MIN_INSTALLMENTS} max={MAX_INSTALLMENTS} onChange={field.onChange}>
                    <ExpectedEnd />
                </CountStepper>
            </div>
        ),
    },
];

export const amountStepFields: Item[] = [amountStepField("totalAmount", isByParcel), amountStepField("installmentAmount", (values) => !isByParcel(values))];
