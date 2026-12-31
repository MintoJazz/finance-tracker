"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { getCurrentDueDay, planMonthlyDueDayAdjustment } from "@/domain/installments/core/installment-deadlines-plan";
import {
    AdjustMonthlyDueDaySchema,
    type AdjustMonthlyDueDayValues,
} from "@/features/adjust-installment-deadlines/schemas/adjust-installment-deadlines.schema";
import { DateChange } from "@/features/adjust-installment-deadlines/components/date-change";
import { DueDayInput } from "@/features/adjust-installment-deadlines/components/due-day-input";
import { getOpenInstallmentsCount } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";

export interface MonthlyDeadlinesFormProps {
    formId: string;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustMonthlyDueDayValues) => Promise<void>;
    onSubmittingChange?: (isSubmitting: boolean) => void;
    onDirtyChange?: (isDirty: boolean) => void;
}

/** Fluxo exclusivo de Prazos — Mês a Mês: altera apenas o dia de vencimento das parcelas em aberto. */
export function MonthlyDeadlinesForm({
    formId,
    installment,
    onSubmit,
    onSubmittingChange,
    onDirtyChange,
}: MonthlyDeadlinesFormProps) {
    const initialDay = getCurrentDueDay(installment);
    const openCount = getOpenInstallmentsCount(installment);

    const form = useForm<AdjustMonthlyDueDayValues>({
        resolver: zodResolver(AdjustMonthlyDueDaySchema),
        defaultValues: { dueDay: initialDay },
    });

    const isSubmitting = form.formState.isSubmitting;
    React.useEffect(() => {
        onSubmittingChange?.(isSubmitting);
    }, [isSubmitting, onSubmittingChange]);

    const isDirty = form.formState.isDirty;
    React.useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const dueDay = form.watch("dueDay");

    const preview = React.useMemo(() => {
        if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return null;
        return planMonthlyDueDayAdjustment({
            nextDueDate: installment.nextDueDate,
            endsAt: installment.endsAt,
            openCount,
            newDueDay: dueDay,
        });
    }, [installment.nextDueDate, installment.endsAt, openCount, dueDay]);

    return (
        <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
        >
            <div className="flex flex-col gap-1.5">
                <Label htmlFor="monthly-due-day">Novo dia de vencimento (1 a 31)</Label>
                <Controller
                    control={form.control}
                    name="dueDay"
                    render={({ field }) => (
                        <DueDayInput id="monthly-due-day" value={field.value} onChange={field.onChange} onBlur={field.onBlur} />
                    )}
                />
                {form.formState.errors.dueDay ? (
                    <p className="text-xs text-destructive">
                        {form.formState.errors.dueDay.message}
                    </p>
                ) : (
                    <span className="text-[11px] text-muted-foreground">
                        Afeta apenas as {openCount}{" "}
                        {openCount === 1 ? "parcela em aberto" : "parcelas em aberto"}. Meses
                        curtos ajustam automaticamente ao último dia do mês.
                    </span>
                )}
            </div>

            {preview && (
                <div className="flex flex-col gap-2 rounded-lg border border-border/70 bg-muted/30 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-medium text-foreground">
                        <Calendar className="size-3.5 text-primary shrink-0" />
                        <span>Prévia das novas datas</span>
                    </div>

                    {preview.previousNextDueDate && preview.newNextDueDate && (
                        <div className="flex items-center justify-between gap-2 text-muted-foreground">
                            <span>Próximo vencimento</span>
                            <DateChange from={preview.previousNextDueDate} to={preview.newNextDueDate} />
                        </div>
                    )}

                    {preview.previousEndsAt && preview.newEndsAt && (
                        <div className="flex items-center justify-between gap-2 text-muted-foreground">
                            <span>Última parcela</span>
                            <DateChange from={preview.previousEndsAt} to={preview.newEndsAt} />
                        </div>
                    )}
                </div>
            )}
        </form>
    );
}
