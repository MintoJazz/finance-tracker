"use client";

import { InstallmentActionSideDrawer } from "@/domain/installments/ui/blocks/action-form/side-drawer";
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
        <InstallmentActionSideDrawer
            isOpen={isOpen}
            title="Ajustar valores e parcelas"
            description={`Reestruture a quantidade e o valor das parcelas em aberto de "${installment.name}".`}
            submitText="Confirmar ajuste"
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => <InstallmentValuesForm {...form} installment={installment} onSubmit={onSubmit} />}
        </InstallmentActionSideDrawer>
    );
}
