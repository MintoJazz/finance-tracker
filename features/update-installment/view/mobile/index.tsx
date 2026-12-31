"use client";

import { InstallmentActionDrawer } from "@/domain/installments/ui/blocks/action-form/drawer";
import { InstallmentEditForm } from "@/features/update-installment/components/edit-form";
import type { EditInstallmentModalProps } from "@/features/update-installment/view/types";

export default function EditInstallmentModalViewMobile({
    isOpen,
    installment,
    wallets,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: EditInstallmentModalProps) {
    return (
        <InstallmentActionDrawer
            isOpen={isOpen}
            title="Editar parcelamento"
            description="Atualize os dados do parcelamento; valores e cartão têm ações próprias."
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            {(form) => (
                <InstallmentEditForm {...form} installment={installment} wallets={wallets} onSubmit={onSubmit} />
            )}
        </InstallmentActionDrawer>
    );
}
