"use client";

import { SideDrawer } from "@/components/side-drawer";
import { WalletForm } from "@/domain/wallets/ui/components/wallet-form";
import type { UpdateWalletModalProps } from "../types";

export default function UpdateWalletModalViewDesktop({
    isOpen,
    form,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: UpdateWalletModalProps) {
    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            title="Editar Carteira"
            description="Altere as informações da sua carteira."
            hasUnsavedChanges={form.formState.isDirty}
        >
            <WalletForm
                form={form}
                onSubmit={onSubmit}
                onCancel={onClose}
                submitText="Salvar alterações"
                submitLoadingText="Salvando..."
            />
        </SideDrawer>
    );
}
