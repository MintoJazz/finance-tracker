"use client";

import { OptionRows, ToggleOptionRow } from "@/components/option-rows";
import { ALREADY_IN_TOTAL_OPTION, alreadyInTotalText } from "@/domain/cycles/ui/components/already-in-total-option";
import { canBeInInvoiceTotal } from "@/features/create-installment/components/in-invoice-total";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import type { FormFieldItem } from "@/types/form.types";

/** Computador: no fim do formulário, só quando alguma parcela cai numa fatura com valor a detalhar. */
export const createInInvoiceTotalField = (options: InstallmentFormOptions): FormFieldItem<InstallmentFormValues> => ({
    name: "inInvoiceTotal",
    hidden: (values) => !canBeInInvoiceTotal(values, options),
    render: ({ field }) => (
        <OptionRows>
            <ToggleOptionRow
                icon={ALREADY_IN_TOTAL_OPTION.icon}
                label={ALREADY_IN_TOTAL_OPTION.label}
                text={alreadyInTotalText(Boolean(field.value))}
                isOn={Boolean(field.value)}
                onChange={field.onChange}
            />
        </OptionRows>
    ),
});
