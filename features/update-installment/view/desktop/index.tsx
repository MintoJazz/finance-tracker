"use client";

import { InstallmentActionSideDrawer } from "@/domain/installments/ui/blocks/action-form/side-drawer";
import { InstallmentEditForm } from "@/features/update-installment/components/edit-form";
import type { EditInstallmentModalProps } from "@/features/update-installment/view/types";

export default function EditInstallmentModalViewDesktop({
    isOpen,
    installment,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: EditInstallmentModalProps) {
    return (
        <InstallmentActionSideDrawer
            isOpen={isOpen}
            title="Editar nome do parcelamento"
            description="Atualize o nome exibido na listagem e, se desejar, nas parcelas existentes."
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => (
                <InstallmentEditForm {...form} installment={installment} onSubmit={onSubmit} />
            )}
        </InstallmentActionSideDrawer>
    );
}
