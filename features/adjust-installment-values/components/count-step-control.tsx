"use client";

import { useMemo } from "react";
import { Minus, Plus } from "lucide-react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { tryPlanInstallmentValuesReconciliation } from "@/domain/installments/core/installment-values-plan";
import { syncAfterCountChange } from "@/domain/installments/core/installment-values-sync";
import { MAX_INSTALLMENTS } from "@/domain/installments/models/installment-form.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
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
        const clamped = Math.max(minTotalInstallments, Math.min(MAX_INSTALLMENTS, nextCount));
        setValue("totalInstallments", clamped, { shouldValidate: true });

        const next = syncAfterCountChange(installment, {
            totalInstallments: clamped,
            editMode: mode,
            installmentAmount: installmentAmount ?? 0,
            totalAmount: totalAmount ?? 0,
        });
        if (next.totalAmount !== (totalAmount ?? 0)) setValue("totalAmount", next.totalAmount, { shouldValidate: true });
        if (next.installmentAmount !== (installmentAmount ?? 0)) {
            setValue("installmentAmount", next.installmentAmount, { shouldValidate: true });
        }
        onLiveChange({
            totalInstallments: clamped,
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
        <div className="flex flex-col items-center gap-3.5 py-5">
            <div className="flex items-center justify-center gap-7">
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => updateCount(currentCount - 1)}
                    disabled={currentCount <= minTotalInstallments}
                    aria-label="Diminuir 1 parcela"
                    className="size-11 rounded-full border-input"
                >
                    <Minus className="size-4" />
                </Button>

                <span className="min-w-14 text-center font-mono text-4xl font-semibold tracking-tight text-foreground tabular-nums">
                    {currentCount}
                </span>

                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => updateCount(currentCount + 1)}
                    disabled={currentCount >= MAX_INSTALLMENTS}
                    aria-label="Aumentar 1 parcela"
                    className="size-11 rounded-full border-input"
                >
                    <Plus className="size-4" />
                </Button>
            </div>

            <span className="text-xs text-muted-foreground tabular-nums">
                Término previsto:{" "}
                <strong className="font-mono font-medium text-foreground">{formatCivilMonthYear(previewEndsAt)}</strong>
            </span>
        </div>
    );
}
