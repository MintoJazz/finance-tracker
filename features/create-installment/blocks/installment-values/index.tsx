"use client";

import * as React from "react";
import { Receipt } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { DataFormFields, VerticalLayout } from "@/components/form";
import { PanelField } from "@/components/option-rows";
import { resolveTotalAmount } from "@/domain/installments/core/installment-amount-mode";
import { computeInstallmentAmount } from "@/domain/installments/core/installment-split";
import { isByParcel, valuesFields } from "@/features/create-installment/components/form-fields";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import { formatMoney } from "@/lib/formatters";
import type { FormFieldItem } from "@/types/form.types";

const LABEL = "Valor e parcelas";

/** O resumo e o erro dos campos que ficam no painel, à vista com ele fechado. */
function ValuesControl() {
    const id = React.useId();
    const { formState: { errors } } = useFormContext<InstallmentFormValues>();
    const [amountMode, totalAmount, installmentAmount, totalInstallments] = useWatch<
        InstallmentFormValues,
        ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"]
    >({ name: ["amountMode", "totalAmount", "installmentAmount", "totalInstallments"] });

    const total = resolveTotalAmount({ amountMode, totalAmount, installmentAmount, totalInstallments });
    const parcel = computeInstallmentAmount(total, totalInstallments);
    const error = (isByParcel({ amountMode }) ? errors.installmentAmount : errors.totalAmount) ?? errors.totalInstallments;

    return (
        <VerticalLayout id={id} label={LABEL} error={error}>
            <PanelField
                id={id}
                aria-invalid={Boolean(error)}
                label={LABEL}
                leading={<Receipt className="size-4 text-muted-foreground" />}
                value={parcel > 0 ? `${totalInstallments}x de ${formatMoney(parcel)} • Total ${formatMoney(total)}` : null}
                placeholder="Informar valor e parcelas"
            >
                <DataFormFields<InstallmentFormValues> fields={valuesFields} />
            </PanelField>
        </VerticalLayout>
    );
}

/** Computador: valor e número de parcelas num campo só. */
export const valuesPanelField: FormFieldItem<InstallmentFormValues> = {
    name: "totalAmount",
    render: () => <ValuesControl />,
};
