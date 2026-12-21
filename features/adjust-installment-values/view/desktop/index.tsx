"use client";

import { InstallmentActionDialog } from "@/domain/installments/ui/blocks/action-form/dialog";
import { InstallmentValuesForm } from "@/features/adjust-installment-values/components/values-form";
import type { AdjustInstallmentValuesModalProps } from "@/features/adjust-installment-values/view/types";

export default function AdjustInstallmentValuesModalViewDesktop({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: AdjustInstallmentValuesModalProps) {
    return (
        <InstallmentActionDialog
            isOpen={isOpen}
            title="Ajustar valores e parcelas"
            description={`Reestruture a quantidade e o valor das parcelas em aberto de "${installment.name}".`}
            submitText="Confirmar ajuste"
            className="sm:max-w-2xl"
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => <InstallmentValuesForm {...form} installment={installment} onSubmit={onSubmit} />}
        </InstallmentActionDialog>
    );
}
