"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { syncAfterTotalChange, syncAfterUnitChange } from "@/domain/installments/core/installment-values-sync";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { AmountEntry } from "@/domain/installments/ui/components/amount-entry";
import type { LiveSummaryState } from "./live-summary";

interface Props {
    installment: InstallmentSummary;
    onLiveChange: (next: LiveSummaryState) => void;
}

/** Mobile, etapa 2: valor centralizado e seletor "Por parcela" / "Total". */
export function AmountStepControl({ installment, onLiveChange }: Props) {
    const { setValue, control } = useFormContext<AdjustInstallmentValuesValues>();
    const [totalInstallments, editMode, installmentAmount, totalAmount] = useWatch({
        control,
        name: ["totalInstallments", "editMode", "installmentAmount", "totalAmount"],
    });

    const count = Number(totalInstallments ?? installment.totalInstallments);
    const mode = editMode ?? "INSTALLMENT_AMOUNT";
    const isUnitMode = mode === "INSTALLMENT_AMOUNT";
    const draft = {
        totalInstallments: count,
        editMode: mode,
        installmentAmount: installmentAmount ?? 0,
        totalAmount: totalAmount ?? 0,
    };

    const handleAmountChange = (nextValue: number) => {
        const next = isUnitMode ? syncAfterUnitChange(installment, draft, nextValue) : syncAfterTotalChange(installment, draft, nextValue);
        setValue("installmentAmount", next.installmentAmount, { shouldValidate: true });
        setValue("totalAmount", next.totalAmount, { shouldValidate: true });
        onLiveChange({ totalInstallments: count, installmentAmount: next.installmentAmount, totalAmount: next.totalAmount });
    };

    return (
        <AmountEntry
            mode={mode}
            value={isUnitMode ? draft.installmentAmount : draft.totalAmount}
            onValueChange={handleAmountChange}
            onModeChange={(next) => setValue("editMode", next, { shouldValidate: true })}
        />
    );
}
