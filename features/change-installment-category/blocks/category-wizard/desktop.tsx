"use client";

import { useMemo } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InstallmentDialogWizard } from "@/domain/installments/ui/blocks/installment-wizard/dialog";
import type { CategoryWizardProps } from "./types";
import { buildCategoryDesktopSteps, categoryInitialData } from "./steps";

export function CategoryWizardDesktop({
    isOpen,
    installment,
    options,
    onSubmit,
    onClose,
    onOpenChangeComplete,
}: CategoryWizardProps) {
    const steps = useMemo(() => buildCategoryDesktopSteps(installment, options), [installment, options]);
    const initialData = useMemo(() => categoryInitialData(installment, options), [installment, options]);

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
                <InstallmentDialogWizard
                    steps={steps}
                    initialData={initialData}
                    onSubmit={onSubmit}
                    onClose={onClose}
                    submitText="Salvar"
                />
            </DialogContent>
        </Dialog>
    );
}
