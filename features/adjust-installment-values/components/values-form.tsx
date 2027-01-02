"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Minus, Plus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { MoneyInput } from "@/components/form";
import {
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { tryPlanInstallmentValuesReconciliation } from "@/domain/installments/core/installment-values-plan";
import {
    syncAfterCountChange,
    syncAfterTotalChange,
    syncAfterUnitChange,
    type InstallmentValuesDraft,
} from "@/domain/installments/core/installment-values-sync";
import {
    MAX_INSTALLMENTS,
    MIN_INSTALLMENTS,
} from "@/domain/installments/models/installment-form.schema";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    AdjustInstallmentValuesSchema,
    type AdjustInstallmentValuesValues,
    type InstallmentValuesEditMode,
} from "@/features/adjust-installment-values/schemas/adjust-installment-values.schema";
import { EditModeToggle } from "@/domain/installments/ui/components/edit-mode-toggle";
import { InstallmentValuesPreviewCard } from "./preview-card";

const MONEY_INPUT_CLASS =
    "flex h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1 font-mono text-lg font-medium tabular-nums transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 dark:bg-input/30 dark:disabled:bg-input/80";

export interface InstallmentValuesFormProps {
    formId: string;
    installment: InstallmentSummary;
    onSubmit: (values: AdjustInstallmentValuesValues) => Promise<void>;
    onSubmittingChange?: (isSubmitting: boolean) => void;
    onDirtyChange?: (isDirty: boolean) => void;
    onValidityChange?: (isValid: boolean) => void;
}

/**
 * Fluxo exclusivo de **Valores e Parcelas**: sincroniza Valor da Parcela <-> Valor Total
 * e quantidade total `N` sobre a cauda em aberto, sem alterar vencimentos das parcelas mantidas.
 */
export function InstallmentValuesForm({
    formId,
    installment,
    onSubmit,
    onSubmittingChange,
    onDirtyChange,
    onValidityChange,
}: InstallmentValuesFormProps) {
    const minTotalInstallments = Math.max(
        installment.consolidatedInstallments,
        installment.consolidatedInstallments === 0 ? MIN_INSTALLMENTS : 1
    );

    const form = useForm<AdjustInstallmentValuesValues>({
        resolver: zodResolver(AdjustInstallmentValuesSchema),
        defaultValues: {
            totalInstallments: installment.totalInstallments,
            editMode: "INSTALLMENT_AMOUNT",
            installmentAmount: installment.installmentAmount,
            totalAmount: installment.totalAmount,
        },
    });

    const isSubmitting = form.formState.isSubmitting;
    React.useEffect(() => {
        onSubmittingChange?.(isSubmitting);
    }, [isSubmitting, onSubmittingChange]);

    const isDirty = form.formState.isDirty;
    React.useEffect(() => {
        onDirtyChange?.(isDirty);
    }, [isDirty, onDirtyChange]);

    const totalInstallments = form.watch("totalInstallments");
    const editMode = form.watch("editMode");
    const installmentAmount = form.watch("installmentAmount");
    const totalAmount = form.watch("totalAmount");

    const isUnitMode = editMode === "INSTALLMENT_AMOUNT";
    const currentCount = Number(totalInstallments) || 0;

    const { plan, error: domainError } = React.useMemo(
        () =>
            tryPlanInstallmentValuesReconciliation({
                totalInstallments: installment.totalInstallments,
                consolidatedInstallments: installment.consolidatedInstallments,
                consolidatedAmount: installment.consolidatedAmount,
                endsAt: installment.endsAt,
                newTotalInstallments: Number(totalInstallments),
                editMode,
                targetAmount: Number(editMode === "INSTALLMENT_AMOUNT" ? installmentAmount : totalAmount),
            }),
        [
            installment.totalInstallments,
            installment.consolidatedInstallments,
            installment.consolidatedAmount,
            installment.endsAt,
            totalInstallments,
            editMode,
            installmentAmount,
            totalAmount,
        ],
    );

    React.useEffect(() => {
        onValidityChange?.(Boolean(plan) && !domainError);
    }, [plan, domainError, onValidityChange]);

    const base = {
        consolidatedInstallments: installment.consolidatedInstallments,
        consolidatedAmount: installment.consolidatedAmount,
    };
    const draft: InstallmentValuesDraft = {
        totalInstallments: currentCount,
        editMode,
        installmentAmount: installmentAmount || 0,
        totalAmount: totalAmount || 0,
    };

    /** Grava só o que mudou em relação ao rascunho atual. */
    const applyDraft = (next: InstallmentValuesDraft) => {
        if (next.editMode !== draft.editMode) form.setValue("editMode", next.editMode);
        if (next.installmentAmount !== draft.installmentAmount) {
            form.setValue("installmentAmount", next.installmentAmount, { shouldValidate: true, shouldDirty: true });
        }
        if (next.totalAmount !== draft.totalAmount) {
            form.setValue("totalAmount", next.totalAmount, { shouldValidate: true, shouldDirty: true });
        }
    };

    const handleInstallmentsChange = (nextCount: number) => {
        form.setValue("totalInstallments", nextCount, { shouldValidate: true, shouldDirty: true });
        applyDraft(syncAfterCountChange(base, { ...draft, totalInstallments: nextCount }));
    };

    const handleStepInstallments = (delta: number) => {
        const start = currentCount > 0 ? currentCount : minTotalInstallments;
        handleInstallmentsChange(Math.max(minTotalInstallments, Math.min(MAX_INSTALLMENTS, start + delta)));
    };

    const handleInstallmentAmountChange = (nextUnit: number) => applyDraft(syncAfterUnitChange(base, draft, nextUnit));

    const handleTotalAmountChange = (nextTotal: number) => applyDraft(syncAfterTotalChange(base, draft, nextTotal));

    const handleEditModeChange = (nextMode: InstallmentValuesEditMode) => {
        form.setValue("editMode", nextMode, { shouldValidate: true, shouldDirty: true });
    };

    return (
        <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-5"
        >
            <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="values-total-installments">
                        Quantidade de parcelas
                    </Label>
                    <Controller
                        control={form.control}
                        name="totalInstallments"
                        render={({ field }) => (
                            <InputGroup className="h-10">
                                <InputGroupAddon align="inline-start">
                                    <InputGroupButton
                                        size="icon-sm"
                                        variant="ghost"
                                        onClick={() => handleStepInstallments(-1)}
                                        disabled={currentCount <= minTotalInstallments}
                                        aria-label="Diminuir 1 parcela"
                                    >
                                        <Minus className="size-4" />
                                    </InputGroupButton>
                                </InputGroupAddon>

                                <InputGroupInput
                                    id="values-total-installments"
                                    type="number"
                                    min={minTotalInstallments}
                                    max={MAX_INSTALLMENTS}
                                    step={1}
                                    value={
                                        typeof field.value === "number" && field.value > 0
                                            ? field.value
                                            : ""
                                    }
                                    onChange={(e) => {
                                        const parsed =
                                            e.target.value === ""
                                                ? 0
                                                : Number(e.target.value);
                                        handleInstallmentsChange(parsed);
                                    }}
                                    onBlur={field.onBlur}
                                    className="text-center font-mono text-base font-medium tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                />

                                <InputGroupAddon align="inline-end">
                                    <InputGroupButton
                                        size="icon-sm"
                                        variant="ghost"
                                        onClick={() => handleStepInstallments(1)}
                                        disabled={currentCount >= MAX_INSTALLMENTS}
                                        aria-label="Aumentar 1 parcela"
                                    >
                                        <Plus className="size-4" />
                                    </InputGroupButton>
                                </InputGroupAddon>
                            </InputGroup>
                        )}
                    />
                    <span className="text-xs text-muted-foreground">
                        Mínimo de {minTotalInstallments}, sem reduzir abaixo do consolidado.
                    </span>
                </div>

                <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                        <Label htmlFor="values-active-amount">
                            {isUnitMode ? "Valor da parcela" : "Valor total"}
                        </Label>

                        <EditModeToggle
                            value={editMode}
                            onChange={handleEditModeChange}
                            labels={{ unit: "Parcela", total: "Total" }}
                            buttonClassName="px-3 py-1"
                        />
                    </div>

                    {isUnitMode ? (
                        <Controller
                            control={form.control}
                            name="installmentAmount"
                            render={({ field }) => (
                                <MoneyInput
                                    id="values-active-amount"
                                    value={field.value}
                                    onChange={(val) =>
                                        handleInstallmentAmountChange(val ?? 0)
                                    }
                                    onBlur={field.onBlur}
                                    placeholder="R$ 0,00"
                                    className={MONEY_INPUT_CLASS}
                                />
                            )}
                        />
                    ) : (
                        <Controller
                            control={form.control}
                            name="totalAmount"
                            render={({ field }) => (
                                <MoneyInput
                                    id="values-active-amount"
                                    value={field.value}
                                    onChange={(val) => handleTotalAmountChange(val ?? 0)}
                                    onBlur={field.onBlur}
                                    placeholder="R$ 0,00"
                                    className={MONEY_INPUT_CLASS}
                                />
                            )}
                        />
                    )}

                    <span className="text-xs text-muted-foreground">
                        {isUnitMode
                            ? "O total é recalculado ao mudar a parcela."
                            : "A parcela é recalculada ao mudar o total."}
                    </span>
                </div>
            </div>

            <InstallmentValuesPreviewCard
                plan={plan}
                consolidatedAmount={installment.consolidatedAmount}
                errorMessage={domainError}
            />
        </form>
    );
}
