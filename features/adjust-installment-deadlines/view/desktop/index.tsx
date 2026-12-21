"use client";

import { useState } from "react";
import { InstallmentActionDialog } from "@/domain/installments/ui/blocks/action-form";
import { MonthlyDeadlinesForm } from "@/features/adjust-installment-deadlines/components/monthly-fields";
import type { AdjustInstallmentDeadlinesModalProps } from "@/features/adjust-installment-deadlines/view/types";

const FORM_ID = "adjust-installment-deadlines-form";

export default function AdjustInstallmentDeadlinesModalViewDesktop({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: AdjustInstallmentDeadlinesModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);

    return (
        <InstallmentActionDialog
            isOpen={isOpen}
            title="Ajustar dia de vencimento"
            description={`Altere o dia de vencimento das parcelas em aberto de "${installment.name}".`}
            formId={FORM_ID}
            submitText="Salvar vencimento"
            isSubmitting={isSubmitting}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <MonthlyDeadlinesForm
                formId={FORM_ID}
                installment={installment}
                onSubmit={onSubmit}
                onSubmittingChange={setIsSubmitting}
            />
        </InstallmentActionDialog>
    );
}
