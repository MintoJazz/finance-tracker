"use client";

import { useMemo } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { tryPlanInstallmentValuesReconciliation } from "@/domain/installments/core/installment-values-plan";
import { syncAfterCountChange } from "@/domain/installments/core/installment-values-sync";
import { MAX_INSTALLMENTS } from "@/domain/installments/models/installment-form.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { CountStepper } from "@/domain/installments/ui/components/count-stepper";
import type { AdjustInstallmentValuesValues } from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { formatCivilMonthYear } from "@/lib/formatters";
import type { LiveSummaryState } from "./live-summary";

interface Props {
    installment: InstallmentSummary;
    minTotalInstallments: number;
    onLiveChange: (next: LiveSummaryState) => void;
}

/** Mobile, etapa 1: stepper de quantidade de parcelas + previsão de término. */
export function CountStepControl({ installment, minTotalInstallments, onLiveChange }: Props) {
    const { setValue, control } = useFormContext<AdjustInstallmentValuesValues>();
    const [totalInstallments, editMode, installmentAmount, totalAmount] = useWatch({
        control,
        name: ["totalInstallments", "editMode", "installmentAmount", "totalAmount"],
    });

    const currentCount = Number(totalInstallments ?? installment.totalInstallments);
    const mode = editMode ?? "INSTALLMENT_AMOUNT";

    const updateCount = (nextCount: number) => {
        setValue("totalInstallments", nextCount, { shouldValidate: true });

        const next = syncAfterCountChange(installment, {
            totalInstallments: nextCount,
            editMode: mode,
            installmentAmount: installmentAmount ?? 0,
            totalAmount: totalAmount ?? 0,
        });
        if (next.totalAmount !== (totalAmount ?? 0)) setValue("totalAmount", next.totalAmount, { shouldValidate: true });
        if (next.installmentAmount !== (installmentAmount ?? 0)) {
            setValue("installmentAmount", next.installmentAmount, { shouldValidate: true });
        }
        onLiveChange({
            totalInstallments: nextCount,
            installmentAmount: next.installmentAmount,
            totalAmount: next.totalAmount,
        });
    };

    const previewEndsAt = useMemo(() => {
        const { plan } = tryPlanInstallmentValuesReconciliation({
            totalInstallments: installment.totalInstallments,
            consolidatedInstallments: installment.consolidatedInstallments,
            consolidatedAmount: installment.consolidatedAmount,
            endsAt: installment.endsAt,
            newTotalInstallments: currentCount,
            editMode: mode,
            targetAmount: Number((mode === "INSTALLMENT_AMOUNT" ? installmentAmount : totalAmount) ?? 0),
        });
        return plan ? plan.newEndsAt : installment.endsAt;
    }, [installment, currentCount, mode, installmentAmount, totalAmount]);

    return (
        <CountStepper value={currentCount} min={minTotalInstallments} max={MAX_INSTALLMENTS} onChange={updateCount}>
            Término previsto: <strong className="font-mono font-medium text-foreground">{formatCivilMonthYear(previewEndsAt)}</strong>
        </CountStepper>
    );
}
