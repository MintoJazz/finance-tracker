"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { InstallmentCategoryForm } from "@/features/change-installment-category/components/category-form";
import type { ChangeInstallmentCategoryModalProps } from "@/features/change-installment-category/view/types";

export default function ChangeInstallmentCategoryModalViewDesktop({
    isOpen,
    installment,
    options,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: ChangeInstallmentCategoryModalProps) {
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
                    <DialogTitle>Trocar categoria</DialogTitle>
                    <DialogDescription>
                        Escolha a nova categoria para &quot;{installment.name}&quot; e defina o escopo.
                    </DialogDescription>
                </DialogHeader>
                <InstallmentCategoryForm
                    installment={installment}
                    options={options}
                    onSubmit={onSubmit}
                    onClose={onClose}
                />
            </DialogContent>
        </Dialog>
    );
}
