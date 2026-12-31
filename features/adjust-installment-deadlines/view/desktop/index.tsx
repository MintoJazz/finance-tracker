"use client";

import { InstallmentActionSideDrawer } from "@/domain/installments/ui/blocks/action-form/side-drawer";
import { MonthlyDeadlinesForm } from "@/features/adjust-installment-deadlines/components/monthly-fields";
import type { AdjustInstallmentDeadlinesModalProps } from "@/features/adjust-installment-deadlines/view/types";

export default function AdjustInstallmentDeadlinesModalViewDesktop({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: AdjustInstallmentDeadlinesModalProps) {
    return (
        <InstallmentActionSideDrawer
            isOpen={isOpen}
            title="Ajustar dia de vencimento"
            description={`Altere o dia de vencimento das parcelas em aberto de "${installment.name}".`}
            submitText="Salvar vencimento"
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => (
                <MonthlyDeadlinesForm {...form} installment={installment} onSubmit={onSubmit} />
            )}
        </InstallmentActionSideDrawer>
    );
}
