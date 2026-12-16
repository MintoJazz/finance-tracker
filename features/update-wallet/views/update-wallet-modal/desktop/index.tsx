"use client";

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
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
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Editar Carteira</DialogTitle>
                    <DialogDescription>
                        Altere as informações da sua carteira.
                    </DialogDescription>
                </DialogHeader>
                <WalletForm
                    form={form}
                    onSubmit={onSubmit}
                    onCancel={onClose}
                    submitText="Salvar alterações"
                    submitLoadingText="Salvando..."
                />
            </DialogContent>
        </Dialog>
    );
}
