"use client";

import { useFormContext } from "react-hook-form";
import { OptionRows } from "@/components/option-rows";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { CategoryOptionRow } from "@/domain/categories/ui/blocks/category-selection";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { PaymentMethodRow } from "@/domain/operations/ui/components/payment-method-row";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import type { EditRecurrenceFormValues } from "@/features/update-recurrence/schemas/update-recurrence.schema";
import type { FormFieldItem } from "@/types/form.types";

interface Props {
    options: OperationOptions;
    direction: RecurrenceSummary["direction"];
    searchTokens: SearchTokens;
}

function OptionalFields({ options, direction, searchTokens }: Props) {
    const { watch, setValue } = useFormContext<EditRecurrenceFormValues>();
    const isIncome = direction === "CREDIT";
    const fallback = isIncome ? "Escolher ao receber" : "Escolher ao pagar";

    return (
        <OptionRows>
            <PaymentMethodRow
                accounts={isIncome ? options.accounts.filter(({ kind }) => kind === "WALLET") : options.accounts}
                label={isIncome ? "Carteira" : "Meio de pagamento"}
                fallback={fallback}
                hint={`Vale para os próximos ${isIncome ? "recebimentos; o que já foi recebido" : "pagamentos; o que já foi pago"} não muda.`}
                value={watch("hasPaymentMethod") ? watch("paymentMethod") : null}
                onChange={(method) => {
                    setValue("paymentMethod", method, { shouldDirty: true });
                    setValue("hasPaymentMethod", method !== null, { shouldDirty: true });
                }}
            />
            <CategoryOptionRow options={options} searchTokens={searchTokens} fallback={fallback} />
        </OptionRows>
    );
}

/** Computador: o meio de pagamento e a categoria, que dá para deixar para depois. */
export const createOptionalFields = (props: Props): FormFieldItem<EditRecurrenceFormValues> => ({
    name: "hasCategory",
    render: () => <OptionalFields {...props} />,
});
