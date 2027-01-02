"use client";

import { WizardSideDrawer } from "@/components/wizard";
import type { CreateInstallmentModalProps } from "@/features/create-installment/view/types";

export default function CreateInstallmentModalViewDesktop({ isOpen, steps, initialData, onSubmit, onClose, onOpenChangeComplete }: CreateInstallmentModalProps) {
    return (
        <WizardSideDrawer
            isOpen={isOpen}
            steps={steps}
            initialData={initialData}
            onSubmit={onSubmit}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            title="Novo parcelamento"
            description="Cadastre uma compra parcelada para acompanhar as parcelas e o que ainda falta pagar."
            pruneInactive={false}
            submitText="Criar parcelamento"
        />
    );
}
