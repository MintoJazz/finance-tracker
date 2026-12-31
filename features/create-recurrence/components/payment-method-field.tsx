"use client";

import { useWatch } from "react-hook-form";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import { PaymentMethodControl, type PaymentMethodControlProps } from "@/domain/operations/ui/components/payment-method-control";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type { FormFieldItem } from "@/types/form.types";

const useIsIncome = () => useWatch<CreateRecurrenceFormValues, "direction">({ name: "direction" }) === "CREDIT";

const Label = () => (useIsIncome() ? "Carteira que recebe" : "Meio de pagamento");

const Hint = () => (useIsIncome() ? "Já vem marcada na hora de receber, e dá para trocar." : "Já vem marcado na hora do pagamento, e dá para trocar.");

/** Despesa oferece carteiras e cartões; receita, só carteiras. */
function Control({ accounts, ...props }: PaymentMethodControlProps) {
    const isIncome = useIsIncome();
    return <PaymentMethodControl {...props} accounts={isIncome ? accounts.filter(({ kind }) => kind === "WALLET") : accounts} />;
}

export const createPaymentMethodField = (accounts: readonly AccountOption[], variant: PaymentMethodControlProps["variant"]): FormFieldItem<CreateRecurrenceFormValues> => ({
    name: "paymentMethod",
    label: variant === "compact" ? <Label /> : undefined,
    description: <Hint />,
    children: (_ctx, { value, onChange, onBlur }) => (
        <Control accounts={accounts} variant={variant} value={value as PaymentMethodRef | null} onChange={onChange} onBlur={onBlur} />
    ),
});
