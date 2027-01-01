"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
    UpdateInstallmentSchema,
    type UpdateInstallmentInput,
    type UpdateInstallmentValues,
} from "@/features/update-installment/schemas/update-installment.schema";
import type { AccountOption } from "@/domain/operations/models/operation-options.schema";
import { PaymentMethodCombobox } from "@/domain/operations/ui/components/payment-method-combobox";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";

export interface InstallmentEditFormProps {
    formId: string;
    installment: InstallmentSummary;
    wallets: readonly AccountOption[];
    onSubmit: (values: UpdateInstallmentValues) => Promise<void>;
    onSubmittingChange?: (isSubmitting: boolean) => void;
    onDirtyChange?: (isDirty: boolean) => void;
}

/**
 * Edição cadastral do parcelamento: o nome (+ sincronização opcional das descrições) e, no mês a mês, a carteira.
 * Parcelamentos não possuem `BalanceAppearance` — o avatar exibido é herdado da `CATEGORY`.
 */
export function InstallmentEditForm({
    formId,
    installment,
    wallets,
    onSubmit,
    onSubmittingChange,
    onDirtyChange,
}: InstallmentEditFormProps) {
    const isMonthly = installment.type === "MONTHLY";
    const form = useForm<UpdateInstallmentInput, unknown, UpdateInstallmentValues>({
        resolver: zodResolver(UpdateInstallmentSchema),
        defaultValues: {
            name: installment.name,
            syncEntryDescriptions: true,
            walletId: isMonthly ? (installment.wallet?.id ?? null) : undefined,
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

    const currentName = form.watch("name");

    return (
        <form
            id={formId}
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
        >
            {/* Identificação visual herdada da categoria (somente leitura) */}
            <div className="flex items-center gap-3 rounded-lg border border-border/70 bg-muted/20 p-3">
                <InstallmentAvatar item={installment} size="md" />
                <div className="flex flex-col min-w-0">
                    <span className="truncate text-sm font-medium text-foreground">
                        {currentName?.trim() || installment.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                        {installment.category ? `${installment.category.name} • Aparência herdada da categoria` : "A classificar"}
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-1.5">
                <Label htmlFor="installment-name">Nome do parcelamento</Label>
                <Input
                    id="installment-name"
                    placeholder="Ex: iPhone, Geladeira, Notebook..."
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    {...form.register("name")}
                />
                {form.formState.errors.name && (
                    <p className="text-xs text-destructive">
                        {form.formState.errors.name.message}
                    </p>
                )}
            </div>

            {isMonthly && (
                <Controller
                    control={form.control}
                    name="walletId"
                    render={({ field, fieldState }) => (
                        <div className="flex flex-col gap-1.5">
                            <Label htmlFor="installment-wallet">Carteira</Label>
                            <PaymentMethodCombobox
                                id="installment-wallet"
                                aria-invalid={fieldState.invalid}
                                accounts={wallets}
                                value={field.value}
                                onChange={(wallet) => field.onChange(wallet?.id ?? null)}
                                onBlur={field.onBlur}
                                placeholder="Escolher ao pagar"
                            />
                            <p className="text-xs text-muted-foreground">Já vem marcada ao pagar as próximas parcelas.</p>
                        </div>
                    )}
                />
            )}

            <Controller
                control={form.control}
                name="syncEntryDescriptions"
                render={({ field }) => (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 p-3">
                        <div className="flex flex-col gap-0.5">
                            <Label
                                htmlFor="sync-entry-descriptions"
                                className="text-sm font-medium cursor-pointer"
                            >
                                Atualizar descrição das parcelas
                            </Label>
                            <span className="text-xs text-muted-foreground">
                                Sincroniza o novo nome nos lançamentos existentes deste parcelamento.
                            </span>
                        </div>
                        <Switch
                            id="sync-entry-descriptions"
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                        />
                    </div>
                )}
            />
        </form>
    );
}
