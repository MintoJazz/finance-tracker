"use client";

import { OptionRows } from "@/components/option-rows";
import { PaymentMethodRow } from "@/domain/operations/ui/components/payment-method-row";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import type { FormFieldItem } from "@/types/form.types";

/** Computador: sem meio de pagamento, mês a mês; com cartão, em fatura (`installmentTypeFor`). */
export const createPaymentMethodOption = ({ accounts }: InstallmentFormOptions): FormFieldItem<InstallmentFormValues> => ({
    name: "paymentMethod",
    render: ({ field }) => (
        <OptionRows>
            <PaymentMethodRow
                accounts={accounts}
                label="Meio de pagamento"
                fallback="Pagar mês a mês"
                value={field.value as InstallmentFormValues["paymentMethod"]}
                onChange={field.onChange}
            />
        </OptionRows>
    ),
});
