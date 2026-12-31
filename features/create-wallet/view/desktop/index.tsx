"use client";

import { SideDrawer } from "@/components/side-drawer";
import { WalletForm } from "@/domain/wallets/ui/components/wallet-form";
import type { CreateWalletModalProps } from "../types";

export default function CreateWalletModalViewDesktop({
    isOpen,
    form,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CreateWalletModalProps) {
    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            title="Nova Carteira"
            description="Crie uma carteira para organizar e gerenciar suas movimentações financeiras."
            hasUnsavedChanges={form.formState.isDirty}
        >
            <WalletForm
                form={form}
                onSubmit={onSubmit}
                onCancel={onClose}
            />
        </SideDrawer>
    );
}
