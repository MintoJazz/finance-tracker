import type { ReactNode } from "react";
import type { FieldValues, Path } from "react-hook-form";
import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import type { FormFieldItem } from "@/types/form.types";
import { PaymentMethodControl } from "./payment-method-control";

/** Campo `paymentMethod` (opcional) de qualquer formulário de acordo, numa tela só dele; no bloco "Opcional", é `PaymentMethodRow`. */
export function paymentMethodField<T extends FieldValues & { paymentMethod?: PaymentMethodRef | null }>(
    accounts: readonly AccountOption[],
    description: ReactNode,
): FormFieldItem<T> {
    return {
        name: "paymentMethod" as Path<T>,
        description,
        children: (_ctx, { value, onChange }) => <PaymentMethodControl accounts={accounts} value={value as PaymentMethodRef | null | undefined} onChange={onChange} />,
    };
}
