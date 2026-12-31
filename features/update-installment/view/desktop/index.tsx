"use client";

import { InstallmentActionSideDrawer } from "@/domain/installments/ui/blocks/action-form/side-drawer";
import { InstallmentEditForm } from "@/features/update-installment/components/edit-form";
import type { EditInstallmentModalProps } from "@/features/update-installment/view/types";

export default function EditInstallmentModalViewDesktop({
    isOpen,
    installment,
    wallets,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: EditInstallmentModalProps) {
    return (
        <InstallmentActionSideDrawer
            isOpen={isOpen}
            title="Editar parcelamento"
            description="Atualize os dados do parcelamento; valores e cartão têm ações próprias."
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => (
                <InstallmentEditForm {...form} installment={installment} wallets={wallets} onSubmit={onSubmit} />
            )}
        </InstallmentActionSideDrawer>
    );
}
