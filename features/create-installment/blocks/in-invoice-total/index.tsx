"use client";

import { OptionPills } from "@/components/option-pills";
import { ALREADY_IN_TOTAL_OPTION } from "@/domain/cycles/ui/components/already-in-total-option";
import { canBeInInvoiceTotal } from "@/features/create-installment/components/in-invoice-total";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";
import type { FormFieldItem } from "@/types/form.types";

/** Computador: a pílula no fim do formulário, para não empurrar os campos ao aparecer, quando alguma parcela cai numa fatura com valor a detalhar. */
export const createInInvoiceTotalField = (options: InstallmentFormOptions): FormFieldItem<InstallmentFormValues> => ({
    name: "inInvoiceTotal",
    hidden: (values) => !canBeInInvoiceTotal(values, options),
    render: ({ field }) => (
        <OptionPills
            options={[{ ...ALREADY_IN_TOTAL_OPTION, key: "inInvoiceTotal", active: Boolean(field.value) }]}
            onSelect={() => field.onChange(!field.value)}
            ariaLabel="Opções do parcelamento"
            className="px-0"
        />
    ),
});
