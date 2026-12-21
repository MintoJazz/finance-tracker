"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { InstallmentDialogWizard } from "@/domain/installments/ui/blocks/installment-wizard/dialog";
import type { CreateInstallmentModalProps } from "@/features/create-installment/view/types";

export default function CreateInstallmentModalViewDesktop({
    isOpen,
    steps,
    initialData,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CreateInstallmentModalProps) {
    return (
        <Dialog
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
        >
            <DialogContent className="sm:max-w-xl max-h-[88dvh] flex flex-col overflow-hidden p-5 gap-0">
                <DialogHeader className="sr-only">
                    <DialogTitle>Novo Parcelamento</DialogTitle>
                    <DialogDescription>
                        Cadastre uma compra parcelada para acompanhar as parcelas e o que ainda falta pagar.
                    </DialogDescription>
                </DialogHeader>
                <InstallmentDialogWizard
                    steps={steps}
                    initialData={initialData}
                    onSubmit={onSubmit}
                    onClose={onClose}
                    submitText="Criar parcelamento"
                />
            </DialogContent>
        </Dialog>
    );
}
