"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { MoneyInput } from "@/components/form";
import { syncAfterTotalChange, syncAfterUnitChange } from "@/domain/installments/core/installment-values-sync";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { EditModeToggle } from "@/domain/installments/ui/components/edit-mode-toggle";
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
        <div className="flex flex-col items-center gap-4 py-3">
            <div className="flex w-full flex-col items-center gap-1">
                <MoneyInput
                    value={isUnitMode ? draft.installmentAmount : draft.totalAmount}
                    onChange={(val) => handleAmountChange(val ?? 0)}
                    aria-label={isUnitMode ? "Valor por parcela" : "Valor total"}
                    className="w-full bg-transparent text-center font-mono text-3xl sm:text-4xl font-semibold tracking-tight text-foreground tabular-nums"
                />
            </div>

            <EditModeToggle
                value={mode}
                onChange={(next) => setValue("editMode", next, { shouldValidate: true })}
                labels={{ unit: "Por parcela", total: "Total" }}
                className="justify-center"
                buttonClassName="px-3.5 py-1.5"
            />
        </div>
    );
}
