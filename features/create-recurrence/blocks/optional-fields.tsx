"use client";

import { useFormContext } from "react-hook-form";
import { OptionRows } from "@/components/option-rows";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { CategoryOptionRow } from "@/domain/categories/ui/blocks/category-selection";
import type { OperationOptions } from "@/domain/operations/models/operation-options.schema";
import { PaymentMethodRow } from "@/domain/operations/ui/components/payment-method-row";
import { AmountRow } from "@/features/create-recurrence/components/amount-row";
import { ClosingDateRow } from "@/features/create-recurrence/components/closing-date-row";
import type { CreateRecurrenceFormValues } from "@/features/create-recurrence/schemas/create-recurrence.schema";
import type { FormFieldItem } from "@/types/form.types";

interface Props {
    options: OperationOptions;
    searchTokens: SearchTokens;
}

function OptionalFields({ options, searchTokens }: Props) {
    const { watch, setValue } = useFormContext<CreateRecurrenceFormValues>();
    const isIncome = watch("direction") === "CREDIT";
    const fallback = isIncome ? "Escolher ao receber" : "Escolher ao pagar";

    return (
        <OptionRows>
            <AmountRow />
            <ClosingDateRow />
            <PaymentMethodRow
                accounts={isIncome ? options.accounts.filter(({ kind }) => kind === "WALLET") : options.accounts}
                label={isIncome ? "Carteira" : "Meio de pagamento"}
                fallback={fallback}
                hint={isIncome ? "Já vem marcada na hora de receber, e dá para trocar." : "Já vem marcado na hora do pagamento, e dá para trocar."}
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

/** Computador: valor, fechamento, meio de pagamento e categoria, que dá para deixar como estão. */
export const createOptionalFields = (props: Props): FormFieldItem<CreateRecurrenceFormValues> => ({
    name: "hasCategory",
    render: () => <OptionalFields {...props} />,
});
