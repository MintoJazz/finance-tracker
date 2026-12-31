import type { ReactNode } from "react";
import type { FieldValues, Path } from "react-hook-form";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import type { FormFieldItem } from "@/types/form.types";
import { PaymentMethodControl, type PaymentMethodControlProps } from "./payment-method-control";

interface Options extends Pick<PaymentMethodControlProps, "variant"> {
    label?: string;
    description?: ReactNode;
}

/** Campo `paymentMethod` (opcional) de qualquer formulário de acordo. */
export function paymentMethodField<T extends FieldValues & { paymentMethod?: PaymentMethodRef | null }>(
    accounts: readonly AccountOption[],
    { variant, label, description }: Options,
): FormFieldItem<T> {
    return {
        name: "paymentMethod" as Path<T>,
        label,
        description,
        children: (_ctx, { value, onChange, onBlur }) => (
            <PaymentMethodControl accounts={accounts} variant={variant} value={value as PaymentMethodRef | null | undefined} onChange={onChange} onBlur={onBlur} />
        ),
    };
}
